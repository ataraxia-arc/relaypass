// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {Test} from "forge-std/Test.sol";
import {MembershipRegistry} from "../../src/MembershipRegistry.sol";
import {AccessController} from "../../src/AccessController.sol";
import {EtherArcade} from "../../src/EtherArcade.sol";
import {EtherPassIds} from "../../src/libraries/EtherPassIds.sol";
import {MockCallbackProxy} from "../mocks/MockCallbackProxy.sol";

contract EtherPassHandler is Test {
    MembershipRegistry public registry;
    AccessController public controller;
    EtherArcade public arcade;
    MockCallbackProxy public proxy;

    address public issuer;
    address public reactive;
    address[] public actors;

    bool public versionMonotonic = true;
    bool public resourcesHonest = true;
    bool public revocationHeld = true;
    mapping(address => uint256) public revokeWatermark;

    bytes32 internal constant PERMISSION = EtherPassIds.PREMIUM_GENERATION;

    constructor() {
        issuer = makeAddr("inv-issuer");
        reactive = makeAddr("inv-reactive");
        proxy = new MockCallbackProxy();
        registry = new MembershipRegistry(issuer, makeAddr("inv-registrar"), 0.001 ether, 30 days);
        controller = new AccessController(address(proxy), reactive, 84_532, address(registry), 1, PERMISSION);
        arcade = new EtherArcade(address(controller), 1);
        actors.push(makeAddr("inv-a"));
        actors.push(makeAddr("inv-b"));
        actors.push(makeAddr("inv-c"));
        for (uint256 i; i < actors.length; ++i) {
            vm.deal(actors[i], 100 ether);
        }
    }

    function purchase(uint256 seed) external {
        address actor = actors[seed % actors.length];
        uint256 before = registry.getMembership(actor, 1).version;
        vm.prank(actor);
        try registry.purchasePass{value: 0.001 ether}(1) {
            uint256 afterVersion = registry.getMembership(actor, 1).version;
            if (afterVersion <= before) versionMonotonic = false;
        } catch {}
    }

    function renew(uint256 seed) external {
        address actor = actors[seed % actors.length];
        uint256 before = registry.getMembership(actor, 1).version;
        vm.prank(actor);
        try registry.renewPass{value: 0.001 ether}(1) {
            uint256 afterVersion = registry.getMembership(actor, 1).version;
            if (afterVersion <= before) versionMonotonic = false;
        } catch {}
    }

    function revoke(uint256 seed) external {
        address actor = actors[seed % actors.length];
        uint256 before = registry.getMembership(actor, 1).version;
        vm.prank(issuer);
        try registry.revokePass(actor, 1) {
            uint256 afterVersion = registry.getMembership(actor, 1).version;
            if (afterVersion <= before) versionMonotonic = false;
        } catch {}
    }

    function deliver(uint256 seed, uint256 version, bool active, uint256 expiry) external {
        address actor = actors[seed % actors.length];
        version = bound(version, 0, 12);
        expiry = bound(expiry, 0, block.timestamp + 120 days);
        uint256 before = controller.getEntitlement(actor, 1, PERMISSION).version;
        vm.prank(address(proxy));
        try controller.applyMembershipUpdate(reactive, actor, 1, PERMISSION, expiry, active, version) {
            uint256 afterVersion = controller.getEntitlement(actor, 1, PERMISSION).version;
            bool storedActive = controller.getEntitlement(actor, 1, PERMISSION).active;
            if (afterVersion < before) versionMonotonic = false;
            if (!storedActive && afterVersion > revokeWatermark[actor]) {
                revokeWatermark[actor] = afterVersion;
            }
            if (revokeWatermark[actor] != 0 && storedActive && afterVersion == revokeWatermark[actor]) {
                revocationHeld = false;
            }
        } catch {}
    }

    function spoof(uint256 seed) external {
        address actor = actors[seed % actors.length];
        uint256 before = controller.getEntitlement(actor, 1, PERMISSION).version;
        vm.prank(actor);
        try controller.applyMembershipUpdate(
            reactive, actor, 1, PERMISSION, block.timestamp + 1 days, true, before + 1
        ) {
            resourcesHonest = false;
        } catch {}
    }

    function premium(uint256 seed) external {
        address actor = actors[seed % actors.length];
        uint256 before = arcade.getResourceBalance(actor);
        bool allowed = controller.hasAccess(actor, 1, PERMISSION);
        vm.prank(actor);
        try arcade.generatePremium() {
            if (!allowed || arcade.getResourceBalance(actor) != before + 50) resourcesHonest = false;
        } catch {
            if (arcade.getResourceBalance(actor) != before) resourcesHonest = false;
        }
    }

    function standard(uint256 seed) external {
        address actor = actors[seed % actors.length];
        uint256 before = arcade.getResourceBalance(actor);
        vm.prank(actor);
        arcade.generateStandard();
        if (arcade.getResourceBalance(actor) != before + 10) resourcesHonest = false;
    }

    function skipTime(uint256 delta) external {
        delta = bound(delta, 0, 90 days);
        vm.warp(block.timestamp + delta);
    }
}

contract EtherPassInvariantTest is Test {
    EtherPassHandler internal handler;

    function setUp() public {
        handler = new EtherPassHandler();
        targetContract(address(handler));
    }

    function invariant_versionsNeverDecrease() public view {
        assertTrue(handler.versionMonotonic());
    }

    function invariant_revocationNotRestoredBySameVersion() public view {
        assertTrue(handler.revocationHeld());
    }

    function invariant_resourcesOnlyIncreaseOnSuccess() public view {
        assertTrue(handler.resourcesHonest());
    }

    function invariant_proceedsBackedByBalance() public view {
        assertGe(address(handler.registry()).balance, handler.registry().proceedsOf(handler.issuer()));
    }

    function invariant_unauthorizedPremiumCannotSucceed() public view {
        assertTrue(handler.resourcesHonest());
    }
}
