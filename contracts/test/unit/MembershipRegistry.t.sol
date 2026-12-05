// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {Vm} from "forge-std/Vm.sol";
import {EtherPassFixture} from "../utils/EtherPassFixture.sol";
import {MembershipRegistry} from "../../src/MembershipRegistry.sol";
import {IMembershipRegistry} from "../../src/interfaces/IMembershipRegistry.sol";
import {EtherPassIds} from "../../src/libraries/EtherPassIds.sol";
import {RejectEther} from "../mocks/RejectEther.sol";
import {ReentrantIssuer} from "../mocks/ReentrantIssuer.sol";

contract MembershipRegistryTest is EtherPassFixture {
    event MembershipUpdated(
        address indexed member, uint256 indexed passId, uint256 expiresAt, bool active, uint256 version
    );

    function test_initialFoundersConfig() public view {
        IMembershipRegistry.PassConfig memory pass = registry.getPass(PASS);
        assertEq(pass.issuer, issuer);
        assertEq(pass.priceWei, PRICE);
        assertEq(pass.duration, DURATION);
        assertEq(pass.permissionId, PERMISSION);
        assertTrue(pass.exists);
        assertTrue(pass.saleEnabled);
        assertEq(registry.registrar(), registrar);
        assertEq(registry.RESYNC_COOLDOWN(), 1 hours);
        assertEq(PASS, 1);
        assertEq(PERMISSION, keccak256("ETHER_ARCADE_PREMIUM_GENERATION"));
    }

    function test_rejectZeroAddressAndInvalidConfig() public {
        vm.expectRevert(IMembershipRegistry.ZeroAddress.selector);
        new MembershipRegistry(address(0), registrar, PRICE, DURATION);
        vm.expectRevert(IMembershipRegistry.ZeroAddress.selector);
        new MembershipRegistry(issuer, address(0), PRICE, DURATION);
        vm.expectRevert(IMembershipRegistry.InvalidConfig.selector);
        new MembershipRegistry(issuer, registrar, 0, DURATION);
        vm.expectRevert(IMembershipRegistry.InvalidConfig.selector);
        new MembershipRegistry(issuer, registrar, PRICE, 0);
    }

    function test_createPassAuthorizationAndValidation() public {
        vm.expectRevert(abi.encodeWithSelector(IMembershipRegistry.Unauthorized.selector, member));
        vm.prank(member);
        registry.createPass(2, member, 1, 1 days, keccak256("OTHER"), true);

        vm.expectRevert(IMembershipRegistry.InvalidConfig.selector);
        vm.prank(registrar);
        registry.createPass(0, issuer, 1, 1 days, keccak256("OTHER"), true);

        vm.expectRevert(abi.encodeWithSelector(IMembershipRegistry.PassExists.selector, PASS));
        vm.prank(registrar);
        registry.createPass(PASS, issuer, 1, 1 days, PERMISSION, true);

        vm.prank(registrar);
        registry.createPass(2, other, 5, 7 days, keccak256("OTHER"), false);
        IMembershipRegistry.PassConfig memory created = registry.getPass(2);
        assertEq(created.issuer, other);
        assertEq(created.priceWei, 5);
        assertFalse(created.saleEnabled);
        assertEq(created.permissionId, keccak256("OTHER"));
    }

    function test_purchaseRecordsOwnershipPaymentAndEvent() public {
        uint256 start = block.timestamp;
        vm.expectEmit(true, true, false, true, address(registry));
        emit MembershipUpdated(member, PASS, start + DURATION, true, 1);

        IMembershipRegistry.Membership memory membership = _buy(member);
        assertEq(membership.purchasedAt, start);
        assertEq(membership.expiresAt, start + DURATION);
        assertEq(membership.version, 1);
        assertTrue(membership.active);
        assertTrue(registry.isMembershipActive(member, PASS));
        assertEq(registry.proceedsOf(issuer), PRICE);
        assertEq(address(registry).balance, PRICE);
        assertEq(registry.getMembership(other, PASS).version, 0);
    }

    function test_rejectBadPaymentsUnknownPassAndDisabledSale() public {
        vm.expectRevert(abi.encodeWithSelector(IMembershipRegistry.IncorrectPayment.selector, PRICE, PRICE - 1));
        vm.prank(member);
        registry.purchasePass{value: PRICE - 1}(PASS);

        vm.expectRevert(abi.encodeWithSelector(IMembershipRegistry.IncorrectPayment.selector, PRICE, PRICE + 1));
        vm.prank(member);
        registry.purchasePass{value: PRICE + 1}(PASS);

        vm.expectRevert(abi.encodeWithSelector(IMembershipRegistry.PassNotFound.selector, 99));
        vm.prank(member);
        registry.purchasePass{value: PRICE}(99);

        vm.prank(issuer);
        registry.setSaleEnabled(PASS, false);
        vm.expectRevert(abi.encodeWithSelector(IMembershipRegistry.SaleDisabled.selector, PASS));
        vm.prank(member);
        registry.purchasePass{value: PRICE}(PASS);
    }

    function test_duplicateActivePurchaseRejected() public {
        _buy(member);
        vm.expectRevert(abi.encodeWithSelector(IMembershipRegistry.DuplicateActiveMembership.selector, member, PASS));
        vm.prank(member);
        registry.purchasePass{value: PRICE}(PASS);
    }

    function test_activeRenewalExtendsFromExpiry() public {
        IMembershipRegistry.Membership memory bought = _buy(member);
        uint256 warpTo = bought.purchasedAt + 3 days;
        vm.warp(warpTo);
        vm.prank(member);
        registry.renewPass{value: PRICE}(PASS);
        IMembershipRegistry.Membership memory renewed = registry.getMembership(member, PASS);
        assertEq(renewed.expiresAt, bought.expiresAt + DURATION);
        assertEq(renewed.version, 2);
        assertEq(renewed.purchasedAt, bought.purchasedAt);
        assertTrue(renewed.active);
        assertEq(registry.proceedsOf(issuer), PRICE * 2);
    }

    function test_expiredRenewalStartsFromNow() public {
        IMembershipRegistry.Membership memory bought = _buy(member);
        uint256 later = bought.expiresAt + 5 days;
        vm.warp(later);
        assertFalse(registry.isMembershipActive(member, PASS));
        vm.expectRevert(abi.encodeWithSelector(IMembershipRegistry.RenewalRequired.selector, member, PASS));
        vm.prank(member);
        registry.purchasePass{value: PRICE}(PASS);

        vm.prank(member);
        registry.renewPass{value: PRICE}(PASS);
        IMembershipRegistry.Membership memory renewed = registry.getMembership(member, PASS);
        assertEq(renewed.expiresAt, later + DURATION);
        assertEq(renewed.version, 2);
        assertTrue(registry.isMembershipActive(member, PASS));
    }

    function test_expirationBoundary() public {
        IMembershipRegistry.Membership memory bought = _buy(member);
        vm.warp(bought.expiresAt - 1);
        assertTrue(registry.isMembershipActive(member, PASS));
        vm.warp(bought.expiresAt);
        assertFalse(registry.isMembershipActive(member, PASS));
        vm.warp(bought.expiresAt + 1);
        assertFalse(registry.isMembershipActive(member, PASS));
        IMembershipRegistry.Membership memory stored = registry.getMembership(member, PASS);
        assertEq(stored.version, 1);
        assertTrue(stored.active);
    }

    function test_revokedRenewalRejectedAndRepurchaseKeepsVersion() public {
        _buy(member);
        vm.prank(issuer);
        registry.revokePass(member, PASS);
        IMembershipRegistry.Membership memory revoked = registry.getMembership(member, PASS);
        assertEq(revoked.version, 2);
        assertFalse(revoked.active);
        assertFalse(registry.isMembershipActive(member, PASS));

        vm.expectRevert(abi.encodeWithSelector(IMembershipRegistry.MembershipRevoked.selector, member, PASS));
        vm.prank(member);
        registry.renewPass{value: PRICE}(PASS);

        uint256 nowTs = block.timestamp + 10;
        vm.warp(nowTs);
        vm.prank(member);
        registry.purchasePass{value: PRICE}(PASS);
        IMembershipRegistry.Membership memory again = registry.getMembership(member, PASS);
        assertEq(again.version, 3);
        assertTrue(again.active);
        assertEq(again.purchasedAt, nowTs);
        assertEq(again.expiresAt, nowTs + DURATION);
    }

    function test_revocationAuthorization() public {
        vm.expectRevert(abi.encodeWithSelector(IMembershipRegistry.MembershipNotFound.selector, member, PASS));
        vm.prank(issuer);
        registry.revokePass(member, PASS);

        _buy(member);
        vm.expectRevert(abi.encodeWithSelector(IMembershipRegistry.Unauthorized.selector, member));
        vm.prank(member);
        registry.revokePass(member, PASS);
        vm.expectRevert(abi.encodeWithSelector(IMembershipRegistry.Unauthorized.selector, registrar));
        vm.prank(registrar);
        registry.revokePass(member, PASS);

        uint256 expiry = registry.getMembership(member, PASS).expiresAt;
        vm.prank(issuer);
        registry.revokePass(member, PASS);
        IMembershipRegistry.Membership memory revoked = registry.getMembership(member, PASS);
        assertEq(revoked.expiresAt, expiry);
        assertFalse(revoked.active);

        vm.expectRevert(abi.encodeWithSelector(IMembershipRegistry.AlreadyRevoked.selector, member, PASS));
        vm.prank(issuer);
        registry.revokePass(member, PASS);
    }

    function test_memberIsolation() public {
        _buy(member);
        assertEq(registry.getMembership(other, PASS).version, 0);
        assertFalse(registry.isMembershipActive(other, PASS));
        vm.prank(issuer);
        registry.revokePass(member, PASS);
        _buy(other);
        assertTrue(registry.isMembershipActive(other, PASS));
        assertFalse(registry.isMembershipActive(member, PASS));
    }

    function test_resynchronizationDoesNotMutate() public {
        IMembershipRegistry.Membership memory bought = _buy(member);
        vm.expectRevert(abi.encodeWithSelector(IMembershipRegistry.Unauthorized.selector, other));
        vm.prank(other);
        registry.resyncMembership(member, PASS);

        vm.expectRevert(abi.encodeWithSelector(IMembershipRegistry.MembershipNotFound.selector, other, PASS));
        vm.prank(other);
        registry.resyncMembership(other, PASS);

        vm.recordLogs();
        vm.prank(member);
        registry.resyncMembership(member, PASS);
        IMembershipRegistry.Membership memory replayed = registry.getMembership(member, PASS);
        assertEq(replayed.version, bought.version);
        assertEq(replayed.expiresAt, bought.expiresAt);
        assertEq(replayed.purchasedAt, bought.purchasedAt);
        assertEq(registry.proceedsOf(issuer), PRICE);

        vm.expectRevert(abi.encodeWithSelector(IMembershipRegistry.ResyncCooldown.selector, block.timestamp + 1 hours));
        vm.prank(issuer);
        registry.resyncMembership(member, PASS);

        vm.warp(block.timestamp + 1 hours);
        vm.prank(issuer);
        registry.resyncMembership(member, PASS);
        assertEq(registry.getMembership(member, PASS).version, bought.version);
    }

    function test_priceAndSaleControls() public {
        vm.expectRevert(abi.encodeWithSelector(IMembershipRegistry.Unauthorized.selector, member));
        vm.prank(member);
        registry.setPrice(PASS, 2);

        vm.expectRevert(IMembershipRegistry.InvalidConfig.selector);
        vm.prank(issuer);
        registry.setPrice(PASS, 0);

        vm.prank(issuer);
        registry.setPrice(PASS, 2);
        assertEq(registry.getPass(PASS).priceWei, 2);
        assertEq(registry.getPass(PASS).duration, DURATION);
        assertEq(registry.getPass(PASS).permissionId, PERMISSION);

        vm.prank(member);
        registry.purchasePass{value: 2}(PASS);
        vm.prank(issuer);
        registry.setSaleEnabled(PASS, false);
        vm.prank(member);
        registry.renewPass{value: 2}(PASS);
        assertEq(registry.getMembership(member, PASS).version, 2);
    }

    function test_withdrawalAccountingAndFailure() public {
        _buy(member);
        vm.expectRevert(abi.encodeWithSelector(IMembershipRegistry.InsufficientProceeds.selector, 0, PRICE));
        vm.prank(member);
        registry.withdraw(PRICE);

        vm.expectRevert(abi.encodeWithSelector(IMembershipRegistry.InsufficientProceeds.selector, 0, 1));
        vm.prank(other);
        registry.withdraw(1);

        vm.expectRevert(IMembershipRegistry.ZeroAmount.selector);
        vm.prank(issuer);
        registry.withdraw(0);

        vm.expectRevert(abi.encodeWithSelector(IMembershipRegistry.InsufficientProceeds.selector, PRICE, PRICE + 1));
        vm.prank(issuer);
        registry.withdraw(PRICE + 1);

        uint256 before = issuer.balance;
        vm.prank(issuer);
        registry.withdraw(PRICE);
        assertEq(issuer.balance, before + PRICE);
        assertEq(registry.proceedsOf(issuer), 0);
        assertEq(address(registry).balance, 0);
    }

    function test_failedWithdrawalDoesNotChangeProceeds() public {
        RejectEther sink = new RejectEther();
        MembershipRegistry custom = new MembershipRegistry(address(sink), registrar, PRICE, DURATION);
        vm.prank(member);
        custom.purchasePass{value: PRICE}(PASS);
        vm.prank(address(sink));
        vm.expectRevert(IMembershipRegistry.TransferFailed.selector);
        custom.withdraw(PRICE);
        assertEq(custom.proceedsOf(address(sink)), PRICE);
        assertEq(address(custom).balance, PRICE);
    }

    function test_reentrancyOnWithdraw() public {
        ReentrantIssuer attacker = new ReentrantIssuer();
        MembershipRegistry custom = new MembershipRegistry(address(attacker), registrar, PRICE, DURATION);
        attacker.setRegistry(custom);
        vm.prank(member);
        custom.purchasePass{value: PRICE}(PASS);
        vm.expectRevert();
        attacker.withdraw(PRICE);
        assertEq(custom.proceedsOf(address(attacker)), PRICE);
        assertEq(address(custom).balance, PRICE);
    }

    function test_directTransferRejected() public {
        vm.expectRevert(IMembershipRegistry.DirectPaymentRejected.selector);
        (bool ok,) = address(registry).call{value: 1}("");
        ok;
        assertEq(address(registry).balance, 0);
    }

    function test_canonicalTopicFromPurchase() public {
        vm.recordLogs();
        _buy(member);
        bytes32 topic = keccak256("MembershipUpdated(address,uint256,uint256,bool,uint256)");
        Vm.Log[] memory logs = vm.getRecordedLogs();
        bool found;
        for (uint256 i; i < logs.length; ++i) {
            if (logs[i].topics[0] == topic && logs[i].emitter == address(registry)) {
                found = true;
                assertEq(logs[i].topics.length, 3);
                (uint256 expiresAt, bool active, uint256 version) = abi.decode(logs[i].data, (uint256, bool, uint256));
                assertEq(version, 1);
                assertTrue(active);
                assertGt(expiresAt, block.timestamp);
            }
        }
        assertTrue(found);
    }

    function test_missingPassReadIsEmpty() public view {
        assertFalse(registry.getPass(42).exists);
        assertEq(registry.getMembership(member, PASS).version, 0);
    }

    function test_renewalStillAllowedWhenSaleDisabled() public pure {
        // Covered inside test_priceAndSaleControls. This locks the policy name.
        assertEq(EtherPassIds.FOUNDERS_PRICE_WEI, 0.001 ether);
        assertEq(EtherPassIds.FOUNDERS_DURATION, 30 days);
    }
}
