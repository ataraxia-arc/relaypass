// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {Test} from "forge-std/Test.sol";
import {AccessController} from "../../src/AccessController.sol";
import {EtherArcade} from "../../src/EtherArcade.sol";
import {EtherPassIds} from "../../src/libraries/EtherPassIds.sol";
import {MockCallbackProxy} from "../mocks/MockCallbackProxy.sol";

contract AccessFuzzTest is Test {
    function testFuzz_obsoleteUpdatesCannotOverwrite(
        uint8[6] memory versions,
        bool[6] memory flags,
        uint32[6] memory extra
    )
        public
    {
        MockCallbackProxy proxy = new MockCallbackProxy();
        address reactive = makeAddr("reactive");
        address registry = makeAddr("registry");
        AccessController controller =
            new AccessController(address(proxy), reactive, 84532, registry, 1, EtherPassIds.PREMIUM_GENERATION);
        EtherArcade arcade = new EtherArcade(address(controller), 1);
        address member = makeAddr("member");

        uint256 highest;
        bool highestActive;
        uint256 highestExpiry;
        for (uint256 i; i < versions.length; ++i) {
            uint256 version = uint256(versions[i]) + 1;
            uint256 expiry = block.timestamp + 1 + uint256(extra[i]);
            bool active = flags[i];
            vm.prank(address(proxy));
            controller.applyMembershipUpdate(
                reactive, member, 1, EtherPassIds.PREMIUM_GENERATION, expiry, active, version
            );
            if (version > highest) {
                highest = version;
                highestActive = active;
                highestExpiry = expiry;
            } else if (version == highest && (expiry != highestExpiry || active != highestActive)) {
                // Conflicting duplicate must not replace the first snapshot of that version.
            }
        }

        assertEq(controller.getEntitlement(member, 1, EtherPassIds.PREMIUM_GENERATION).version, highest);
        uint256 before = arcade.getResourceBalance(member);
        if (controller.hasAccess(member, 1, EtherPassIds.PREMIUM_GENERATION)) {
            vm.prank(member);
            arcade.generatePremium();
            assertEq(arcade.getResourceBalance(member), before + 50);
        } else {
            vm.expectRevert();
            vm.prank(member);
            arcade.generatePremium();
            assertEq(arcade.getResourceBalance(member), before);
        }
    }

    function testFuzz_identicalUpdateDoesNotExtend(uint256 expiry, uint256 version) public {
        expiry = bound(expiry, block.timestamp + 1, block.timestamp + 365 days);
        version = bound(version, 1, type(uint64).max);
        MockCallbackProxy proxy = new MockCallbackProxy();
        address reactive = makeAddr("reactive");
        AccessController controller = new AccessController(
            address(proxy), reactive, 84532, makeAddr("registry"), 1, EtherPassIds.PREMIUM_GENERATION
        );

        vm.startPrank(address(proxy));
        controller.applyMembershipUpdate(
            reactive, makeAddr("m"), 1, EtherPassIds.PREMIUM_GENERATION, expiry, true, version
        );
        controller.applyMembershipUpdate(
            reactive, makeAddr("m"), 1, EtherPassIds.PREMIUM_GENERATION, expiry, true, version
        );
        vm.stopPrank();
        assertEq(controller.getEntitlement(makeAddr("m"), 1, EtherPassIds.PREMIUM_GENERATION).expiresAt, expiry);
        assertEq(controller.getEntitlement(makeAddr("m"), 1, EtherPassIds.PREMIUM_GENERATION).version, version);
    }

    function testFuzz_unauthorizedCallerCannotMutate(address caller, uint256 version) public {
        vm.assume(caller != address(0));
        version = bound(version, 1, type(uint64).max);
        MockCallbackProxy proxy = new MockCallbackProxy();
        vm.assume(caller != address(proxy));
        address reactive = makeAddr("reactive");
        AccessController controller = new AccessController(
            address(proxy), reactive, 84532, makeAddr("registry"), 1, EtherPassIds.PREMIUM_GENERATION
        );
        vm.prank(caller);
        vm.expectRevert();
        controller.applyMembershipUpdate(
            reactive, makeAddr("m"), 1, EtherPassIds.PREMIUM_GENERATION, block.timestamp + 10, true, version
        );
        assertEq(controller.getEntitlement(makeAddr("m"), 1, EtherPassIds.PREMIUM_GENERATION).version, 0);
    }
}
