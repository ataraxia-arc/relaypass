// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {Test} from "forge-std/Test.sol";
import {MembershipRegistry} from "../../src/MembershipRegistry.sol";
import {IMembershipRegistry} from "../../src/interfaces/IMembershipRegistry.sol";
import {EtherPassIds} from "../../src/libraries/EtherPassIds.sol";

contract MembershipFuzzTest is Test {
    uint256 private constant PASS = 2;

    function testFuzz_renewalNeverShortensAndVersionIncreases(uint256 price, uint256 duration, uint256 elapsed) public {
        price = bound(price, 1, 10 ether);
        duration = bound(duration, 1, 365 days);
        elapsed = bound(elapsed, 0, duration * 3);

        address issuer = makeAddr("issuer");
        address registrar = makeAddr("registrar");
        address member = makeAddr("member");
        vm.deal(member, 1000 ether);

        MembershipRegistry registry = new MembershipRegistry(issuer, registrar, 1, 1);
        vm.prank(registrar);
        registry.createPass(PASS, issuer, price, duration, EtherPassIds.PREMIUM_GENERATION, true);

        vm.prank(member);
        registry.purchasePass{value: price}(PASS);
        IMembershipRegistry.Membership memory bought = registry.getMembership(member, PASS);
        assertEq(bought.version, 1);
        assertEq(bought.expiresAt, block.timestamp + duration);

        vm.warp(block.timestamp + elapsed);
        vm.prank(member);
        registry.renewPass{value: price}(PASS);
        IMembershipRegistry.Membership memory renewed = registry.getMembership(member, PASS);

        assertGt(renewed.version, bought.version);
        assertGt(renewed.expiresAt, bought.expiresAt);
        if (elapsed < duration) {
            assertEq(renewed.expiresAt, bought.expiresAt + duration);
        } else {
            assertEq(renewed.expiresAt, block.timestamp + duration);
        }
        assertEq(registry.proceedsOf(issuer), price * 2);
    }

    function testFuzz_versionsNeverDecreaseAcrossLifecycle(uint96 salt, uint256 steps) public {
        steps = bound(steps, 1, 8);
        address issuer = makeAddr("issuer");
        address registrar = makeAddr("registrar");
        address member = address(uint160(uint256(salt) + 1));
        vm.deal(member, 100 ether);
        MembershipRegistry registry = new MembershipRegistry(issuer, registrar, 1, 7 days);

        uint256 version;
        for (uint256 i; i < steps; ++i) {
            uint256 action = uint256(keccak256(abi.encode(salt, i))) % 3;
            if (action == 0 || version == 0) {
                vm.prank(member);
                try registry.purchasePass{value: 1}(EtherPassIds.FOUNDERS_PASS_ID) {
                    uint256 next = registry.getMembership(member, EtherPassIds.FOUNDERS_PASS_ID).version;
                    assertGt(next, version);
                    version = next;
                } catch {}
            } else if (action == 1) {
                vm.prank(member);
                try registry.renewPass{value: 1}(EtherPassIds.FOUNDERS_PASS_ID) {
                    uint256 next = registry.getMembership(member, EtherPassIds.FOUNDERS_PASS_ID).version;
                    assertGt(next, version);
                    version = next;
                } catch {}
            } else {
                vm.prank(issuer);
                try registry.revokePass(member, EtherPassIds.FOUNDERS_PASS_ID) {
                    uint256 next = registry.getMembership(member, EtherPassIds.FOUNDERS_PASS_ID).version;
                    assertGt(next, version);
                    version = next;
                } catch {}
            }
            assertGe(registry.getMembership(member, EtherPassIds.FOUNDERS_PASS_ID).version, version);
        }
    }
}
