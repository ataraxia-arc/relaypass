// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {Test} from "forge-std/Test.sol";
import {MembershipRegistry} from "../../src/MembershipRegistry.sol";
import {AccessController} from "../../src/AccessController.sol";
import {EtherArcade} from "../../src/EtherArcade.sol";
import {IMembershipRegistry} from "../../src/interfaces/IMembershipRegistry.sol";
import {EtherPassIds} from "../../src/libraries/EtherPassIds.sol";
import {EtherPassNetworks} from "../../src/libraries/EtherPassNetworks.sol";
import {MockCallbackProxy} from "../mocks/MockCallbackProxy.sol";

contract EtherPassFixture is Test {
    MembershipRegistry internal registry;
    AccessController internal controller;
    EtherArcade internal arcade;
    MockCallbackProxy internal proxy;

    address internal issuer;
    address internal registrar;
    address internal reactive;
    address internal member;
    address internal other;

    uint256 internal constant PRICE = 0.001 ether;
    uint256 internal constant DURATION = 30 days;
    uint256 internal constant PASS = EtherPassIds.FOUNDERS_PASS_ID;
    bytes32 internal constant PERMISSION = EtherPassIds.PREMIUM_GENERATION;

    function setUp() public virtual {
        issuer = makeAddr("issuer");
        registrar = makeAddr("registrar");
        reactive = makeAddr("reactive");
        member = makeAddr("member");
        other = makeAddr("other");
        vm.deal(member, 100 ether);
        vm.deal(other, 100 ether);
        vm.deal(issuer, 1 ether);

        proxy = new MockCallbackProxy();
        registry = new MembershipRegistry(issuer, registrar, PRICE, DURATION);
        controller = new AccessController(
            address(proxy), reactive, EtherPassNetworks.BASE_SEPOLIA_CHAIN_ID, address(registry), PASS, PERMISSION
        );
        arcade = new EtherArcade(address(controller), PASS);
    }

    function _buy(address who) internal returns (IMembershipRegistry.Membership memory) {
        vm.prank(who);
        registry.purchasePass{value: PRICE}(PASS);
        return registry.getMembership(who, PASS);
    }

    function _deliver(address who, uint256 expiresAt, bool active, uint256 version) internal {
        vm.prank(address(proxy));
        controller.applyMembershipUpdate(reactive, who, PASS, PERMISSION, expiresAt, active, version);
    }
}
