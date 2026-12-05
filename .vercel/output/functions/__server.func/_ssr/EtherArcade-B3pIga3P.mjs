//#region node_modules/.nitro/vite/services/ssr/assets/EtherArcade-B3pIga3P.js
var MembershipRegistry_default = /*#__PURE__*/ JSON.parse("[{\"type\":\"constructor\",\"inputs\":[{\"name\":\"issuer_\",\"type\":\"address\",\"internalType\":\"address\"},{\"name\":\"registrar_\",\"type\":\"address\",\"internalType\":\"address\"},{\"name\":\"foundersPriceWei_\",\"type\":\"uint256\",\"internalType\":\"uint256\"},{\"name\":\"foundersDuration_\",\"type\":\"uint256\",\"internalType\":\"uint256\"}],\"stateMutability\":\"nonpayable\"},{\"type\":\"receive\",\"stateMutability\":\"payable\"},{\"type\":\"function\",\"name\":\"RESYNC_COOLDOWN\",\"inputs\":[],\"outputs\":[{\"name\":\"\",\"type\":\"uint256\",\"internalType\":\"uint256\"}],\"stateMutability\":\"view\"},{\"type\":\"function\",\"name\":\"createPass\",\"inputs\":[{\"name\":\"passId\",\"type\":\"uint256\",\"internalType\":\"uint256\"},{\"name\":\"issuer\",\"type\":\"address\",\"internalType\":\"address\"},{\"name\":\"priceWei\",\"type\":\"uint256\",\"internalType\":\"uint256\"},{\"name\":\"duration\",\"type\":\"uint256\",\"internalType\":\"uint256\"},{\"name\":\"permissionId\",\"type\":\"bytes32\",\"internalType\":\"bytes32\"},{\"name\":\"saleEnabled\",\"type\":\"bool\",\"internalType\":\"bool\"}],\"outputs\":[],\"stateMutability\":\"nonpayable\"},{\"type\":\"function\",\"name\":\"getMembership\",\"inputs\":[{\"name\":\"member\",\"type\":\"address\",\"internalType\":\"address\"},{\"name\":\"passId\",\"type\":\"uint256\",\"internalType\":\"uint256\"}],\"outputs\":[{\"name\":\"\",\"type\":\"tuple\",\"internalType\":\"struct IMembershipRegistry.Membership\",\"components\":[{\"name\":\"purchasedAt\",\"type\":\"uint256\",\"internalType\":\"uint256\"},{\"name\":\"expiresAt\",\"type\":\"uint256\",\"internalType\":\"uint256\"},{\"name\":\"version\",\"type\":\"uint256\",\"internalType\":\"uint256\"},{\"name\":\"active\",\"type\":\"bool\",\"internalType\":\"bool\"}]}],\"stateMutability\":\"view\"},{\"type\":\"function\",\"name\":\"getPass\",\"inputs\":[{\"name\":\"passId\",\"type\":\"uint256\",\"internalType\":\"uint256\"}],\"outputs\":[{\"name\":\"\",\"type\":\"tuple\",\"internalType\":\"struct IMembershipRegistry.PassConfig\",\"components\":[{\"name\":\"issuer\",\"type\":\"address\",\"internalType\":\"address\"},{\"name\":\"priceWei\",\"type\":\"uint256\",\"internalType\":\"uint256\"},{\"name\":\"duration\",\"type\":\"uint256\",\"internalType\":\"uint256\"},{\"name\":\"permissionId\",\"type\":\"bytes32\",\"internalType\":\"bytes32\"},{\"name\":\"exists\",\"type\":\"bool\",\"internalType\":\"bool\"},{\"name\":\"saleEnabled\",\"type\":\"bool\",\"internalType\":\"bool\"}]}],\"stateMutability\":\"view\"},{\"type\":\"function\",\"name\":\"isMembershipActive\",\"inputs\":[{\"name\":\"member\",\"type\":\"address\",\"internalType\":\"address\"},{\"name\":\"passId\",\"type\":\"uint256\",\"internalType\":\"uint256\"}],\"outputs\":[{\"name\":\"\",\"type\":\"bool\",\"internalType\":\"bool\"}],\"stateMutability\":\"view\"},{\"type\":\"function\",\"name\":\"proceedsOf\",\"inputs\":[{\"name\":\"issuer\",\"type\":\"address\",\"internalType\":\"address\"}],\"outputs\":[{\"name\":\"\",\"type\":\"uint256\",\"internalType\":\"uint256\"}],\"stateMutability\":\"view\"},{\"type\":\"function\",\"name\":\"purchasePass\",\"inputs\":[{\"name\":\"passId\",\"type\":\"uint256\",\"internalType\":\"uint256\"}],\"outputs\":[],\"stateMutability\":\"payable\"},{\"type\":\"function\",\"name\":\"registrar\",\"inputs\":[],\"outputs\":[{\"name\":\"\",\"type\":\"address\",\"internalType\":\"address\"}],\"stateMutability\":\"view\"},{\"type\":\"function\",\"name\":\"renewPass\",\"inputs\":[{\"name\":\"passId\",\"type\":\"uint256\",\"internalType\":\"uint256\"}],\"outputs\":[],\"stateMutability\":\"payable\"},{\"type\":\"function\",\"name\":\"resyncMembership\",\"inputs\":[{\"name\":\"member\",\"type\":\"address\",\"internalType\":\"address\"},{\"name\":\"passId\",\"type\":\"uint256\",\"internalType\":\"uint256\"}],\"outputs\":[],\"stateMutability\":\"nonpayable\"},{\"type\":\"function\",\"name\":\"revokePass\",\"inputs\":[{\"name\":\"member\",\"type\":\"address\",\"internalType\":\"address\"},{\"name\":\"passId\",\"type\":\"uint256\",\"internalType\":\"uint256\"}],\"outputs\":[],\"stateMutability\":\"nonpayable\"},{\"type\":\"function\",\"name\":\"setPrice\",\"inputs\":[{\"name\":\"passId\",\"type\":\"uint256\",\"internalType\":\"uint256\"},{\"name\":\"priceWei\",\"type\":\"uint256\",\"internalType\":\"uint256\"}],\"outputs\":[],\"stateMutability\":\"nonpayable\"},{\"type\":\"function\",\"name\":\"setSaleEnabled\",\"inputs\":[{\"name\":\"passId\",\"type\":\"uint256\",\"internalType\":\"uint256\"},{\"name\":\"enabled\",\"type\":\"bool\",\"internalType\":\"bool\"}],\"outputs\":[],\"stateMutability\":\"nonpayable\"},{\"type\":\"function\",\"name\":\"withdraw\",\"inputs\":[{\"name\":\"amount\",\"type\":\"uint256\",\"internalType\":\"uint256\"}],\"outputs\":[],\"stateMutability\":\"nonpayable\"},{\"type\":\"event\",\"name\":\"MembershipResynced\",\"inputs\":[{\"name\":\"member\",\"type\":\"address\",\"indexed\":true,\"internalType\":\"address\"},{\"name\":\"passId\",\"type\":\"uint256\",\"indexed\":true,\"internalType\":\"uint256\"},{\"name\":\"version\",\"type\":\"uint256\",\"indexed\":false,\"internalType\":\"uint256\"},{\"name\":\"caller\",\"type\":\"address\",\"indexed\":true,\"internalType\":\"address\"}],\"anonymous\":false},{\"type\":\"event\",\"name\":\"MembershipUpdated\",\"inputs\":[{\"name\":\"member\",\"type\":\"address\",\"indexed\":true,\"internalType\":\"address\"},{\"name\":\"passId\",\"type\":\"uint256\",\"indexed\":true,\"internalType\":\"uint256\"},{\"name\":\"expiresAt\",\"type\":\"uint256\",\"indexed\":false,\"internalType\":\"uint256\"},{\"name\":\"active\",\"type\":\"bool\",\"indexed\":false,\"internalType\":\"bool\"},{\"name\":\"version\",\"type\":\"uint256\",\"indexed\":false,\"internalType\":\"uint256\"}],\"anonymous\":false},{\"type\":\"event\",\"name\":\"PassConfigured\",\"inputs\":[{\"name\":\"passId\",\"type\":\"uint256\",\"indexed\":true,\"internalType\":\"uint256\"},{\"name\":\"issuer\",\"type\":\"address\",\"indexed\":true,\"internalType\":\"address\"},{\"name\":\"priceWei\",\"type\":\"uint256\",\"indexed\":false,\"internalType\":\"uint256\"},{\"name\":\"duration\",\"type\":\"uint256\",\"indexed\":false,\"internalType\":\"uint256\"},{\"name\":\"permissionId\",\"type\":\"bytes32\",\"indexed\":true,\"internalType\":\"bytes32\"},{\"name\":\"saleEnabled\",\"type\":\"bool\",\"indexed\":false,\"internalType\":\"bool\"}],\"anonymous\":false},{\"type\":\"event\",\"name\":\"PriceUpdated\",\"inputs\":[{\"name\":\"passId\",\"type\":\"uint256\",\"indexed\":true,\"internalType\":\"uint256\"},{\"name\":\"priceWei\",\"type\":\"uint256\",\"indexed\":false,\"internalType\":\"uint256\"}],\"anonymous\":false},{\"type\":\"event\",\"name\":\"ProceedsWithdrawn\",\"inputs\":[{\"name\":\"issuer\",\"type\":\"address\",\"indexed\":true,\"internalType\":\"address\"},{\"name\":\"amount\",\"type\":\"uint256\",\"indexed\":false,\"internalType\":\"uint256\"}],\"anonymous\":false},{\"type\":\"event\",\"name\":\"SaleUpdated\",\"inputs\":[{\"name\":\"passId\",\"type\":\"uint256\",\"indexed\":true,\"internalType\":\"uint256\"},{\"name\":\"enabled\",\"type\":\"bool\",\"indexed\":false,\"internalType\":\"bool\"}],\"anonymous\":false},{\"type\":\"error\",\"name\":\"AlreadyRevoked\",\"inputs\":[{\"name\":\"member\",\"type\":\"address\",\"internalType\":\"address\"},{\"name\":\"passId\",\"type\":\"uint256\",\"internalType\":\"uint256\"}]},{\"type\":\"error\",\"name\":\"DirectPaymentRejected\",\"inputs\":[]},{\"type\":\"error\",\"name\":\"DuplicateActiveMembership\",\"inputs\":[{\"name\":\"member\",\"type\":\"address\",\"internalType\":\"address\"},{\"name\":\"passId\",\"type\":\"uint256\",\"internalType\":\"uint256\"}]},{\"type\":\"error\",\"name\":\"IncorrectPayment\",\"inputs\":[{\"name\":\"expected\",\"type\":\"uint256\",\"internalType\":\"uint256\"},{\"name\":\"actual\",\"type\":\"uint256\",\"internalType\":\"uint256\"}]},{\"type\":\"error\",\"name\":\"InsufficientProceeds\",\"inputs\":[{\"name\":\"available\",\"type\":\"uint256\",\"internalType\":\"uint256\"},{\"name\":\"requested\",\"type\":\"uint256\",\"internalType\":\"uint256\"}]},{\"type\":\"error\",\"name\":\"InvalidConfig\",\"inputs\":[]},{\"type\":\"error\",\"name\":\"MembershipNotFound\",\"inputs\":[{\"name\":\"member\",\"type\":\"address\",\"internalType\":\"address\"},{\"name\":\"passId\",\"type\":\"uint256\",\"internalType\":\"uint256\"}]},{\"type\":\"error\",\"name\":\"MembershipRevoked\",\"inputs\":[{\"name\":\"member\",\"type\":\"address\",\"internalType\":\"address\"},{\"name\":\"passId\",\"type\":\"uint256\",\"internalType\":\"uint256\"}]},{\"type\":\"error\",\"name\":\"PassExists\",\"inputs\":[{\"name\":\"passId\",\"type\":\"uint256\",\"internalType\":\"uint256\"}]},{\"type\":\"error\",\"name\":\"PassNotFound\",\"inputs\":[{\"name\":\"passId\",\"type\":\"uint256\",\"internalType\":\"uint256\"}]},{\"type\":\"error\",\"name\":\"ReentrancyGuardReentrantCall\",\"inputs\":[]},{\"type\":\"error\",\"name\":\"RenewalRequired\",\"inputs\":[{\"name\":\"member\",\"type\":\"address\",\"internalType\":\"address\"},{\"name\":\"passId\",\"type\":\"uint256\",\"internalType\":\"uint256\"}]},{\"type\":\"error\",\"name\":\"ResyncCooldown\",\"inputs\":[{\"name\":\"readyAt\",\"type\":\"uint256\",\"internalType\":\"uint256\"}]},{\"type\":\"error\",\"name\":\"SaleDisabled\",\"inputs\":[{\"name\":\"passId\",\"type\":\"uint256\",\"internalType\":\"uint256\"}]},{\"type\":\"error\",\"name\":\"TransferFailed\",\"inputs\":[]},{\"type\":\"error\",\"name\":\"Unauthorized\",\"inputs\":[{\"name\":\"caller\",\"type\":\"address\",\"internalType\":\"address\"}]},{\"type\":\"error\",\"name\":\"ZeroAddress\",\"inputs\":[]},{\"type\":\"error\",\"name\":\"ZeroAmount\",\"inputs\":[]}]");
var AccessController_default = [
	{
		"type": "constructor",
		"inputs": [
			{
				"name": "callbackProxy_",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "reactiveSender_",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "originChainId_",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "originRegistry_",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "passId_",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "permissionId_",
				"type": "bytes32",
				"internalType": "bytes32"
			}
		],
		"stateMutability": "nonpayable"
	},
	{
		"type": "receive",
		"stateMutability": "payable"
	},
	{
		"type": "function",
		"name": "_CALLBACK_SENDER",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "_SERVICE_PROVIDER",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "contract IPayable"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "applyMembershipUpdate",
		"inputs": [
			{
				"name": "reactiveSender",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "member",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "passId",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "permissionId",
				"type": "bytes32",
				"internalType": "bytes32"
			},
			{
				"name": "expiresAt",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "active",
				"type": "bool",
				"internalType": "bool"
			},
			{
				"name": "version",
				"type": "uint256",
				"internalType": "uint256"
			}
		],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "callbackDebt",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "callbackReserve",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "coverDebt",
		"inputs": [],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "getEntitlement",
		"inputs": [
			{
				"name": "member",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "passId",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "permissionId",
				"type": "bytes32",
				"internalType": "bytes32"
			}
		],
		"outputs": [{
			"name": "",
			"type": "tuple",
			"internalType": "struct IAccessController.Entitlement",
			"components": [
				{
					"name": "expiresAt",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "version",
					"type": "uint256",
					"internalType": "uint256"
				},
				{
					"name": "active",
					"type": "bool",
					"internalType": "bool"
				}
			]
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "hasAccess",
		"inputs": [
			{
				"name": "member",
				"type": "address",
				"internalType": "address"
			},
			{
				"name": "passId",
				"type": "uint256",
				"internalType": "uint256"
			},
			{
				"name": "permissionId",
				"type": "bytes32",
				"internalType": "bytes32"
			}
		],
		"outputs": [{
			"name": "",
			"type": "bool",
			"internalType": "bool"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "originChainId",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "originRegistry",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "pay",
		"inputs": [{
			"name": "amount_",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "supportedPassId",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "supportedPermissionId",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"stateMutability": "view"
	},
	{
		"type": "event",
		"name": "EntitlementUpdated",
		"inputs": [
			{
				"name": "member",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "passId",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			},
			{
				"name": "permissionId",
				"type": "bytes32",
				"indexed": true,
				"internalType": "bytes32"
			},
			{
				"name": "expiresAt",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			},
			{
				"name": "active",
				"type": "bool",
				"indexed": false,
				"internalType": "bool"
			},
			{
				"name": "version",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			}
		],
		"anonymous": false
	},
	{
		"type": "event",
		"name": "UpdateIgnored",
		"inputs": [
			{
				"name": "member",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "passId",
				"type": "uint256",
				"indexed": true,
				"internalType": "uint256"
			},
			{
				"name": "permissionId",
				"type": "bytes32",
				"indexed": true,
				"internalType": "bytes32"
			},
			{
				"name": "version",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			},
			{
				"name": "reason",
				"type": "uint8",
				"indexed": false,
				"internalType": "uint8"
			}
		],
		"anonymous": false
	},
	{
		"type": "error",
		"name": "CallbackNotAuthorized",
		"inputs": [{
			"name": "sender_",
			"type": "address",
			"internalType": "address"
		}, {
			"name": "expectedSender_",
			"type": "address",
			"internalType": "address"
		}]
	},
	{
		"type": "error",
		"name": "InsufficientFunds",
		"inputs": [{
			"name": "required_",
			"type": "uint256",
			"internalType": "uint256"
		}, {
			"name": "available_",
			"type": "uint256",
			"internalType": "uint256"
		}]
	},
	{
		"type": "error",
		"name": "InvalidConfig",
		"inputs": []
	},
	{
		"type": "error",
		"name": "InvalidVersion",
		"inputs": []
	},
	{
		"type": "error",
		"name": "NotAuthorized",
		"inputs": [{
			"name": "sender_",
			"type": "address",
			"internalType": "address"
		}, {
			"name": "provider_",
			"type": "address",
			"internalType": "address"
		}]
	},
	{
		"type": "error",
		"name": "TransferFailed",
		"inputs": []
	},
	{
		"type": "error",
		"name": "UnsupportedPass",
		"inputs": [{
			"name": "passId",
			"type": "uint256",
			"internalType": "uint256"
		}]
	},
	{
		"type": "error",
		"name": "UnsupportedPermission",
		"inputs": [{
			"name": "permissionId",
			"type": "bytes32",
			"internalType": "bytes32"
		}]
	},
	{
		"type": "error",
		"name": "ZeroAddress",
		"inputs": []
	}
];
var EtherArcade_default = [
	{
		"type": "constructor",
		"inputs": [{
			"name": "accessController_",
			"type": "address",
			"internalType": "address"
		}, {
			"name": "foundersPassId_",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "PREMIUM_AMOUNT",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "PREMIUM_GENERATION",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "bytes32",
			"internalType": "bytes32"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "STANDARD_AMOUNT",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "accessController",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "address",
			"internalType": "address"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "foundersPassId",
		"inputs": [],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "function",
		"name": "generatePremium",
		"inputs": [],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "generateStandard",
		"inputs": [],
		"outputs": [],
		"stateMutability": "nonpayable"
	},
	{
		"type": "function",
		"name": "getResourceBalance",
		"inputs": [{
			"name": "member",
			"type": "address",
			"internalType": "address"
		}],
		"outputs": [{
			"name": "",
			"type": "uint256",
			"internalType": "uint256"
		}],
		"stateMutability": "view"
	},
	{
		"type": "event",
		"name": "ResourcesGenerated",
		"inputs": [
			{
				"name": "member",
				"type": "address",
				"indexed": true,
				"internalType": "address"
			},
			{
				"name": "amount",
				"type": "uint256",
				"indexed": false,
				"internalType": "uint256"
			},
			{
				"name": "premium",
				"type": "bool",
				"indexed": false,
				"internalType": "bool"
			}
		],
		"anonymous": false
	},
	{
		"type": "error",
		"name": "InvalidConfig",
		"inputs": []
	},
	{
		"type": "error",
		"name": "PremiumAccessRequired",
		"inputs": [{
			"name": "member",
			"type": "address",
			"internalType": "address"
		}]
	},
	{
		"type": "error",
		"name": "ZeroAddress",
		"inputs": []
	}
];
//#endregion
export { EtherArcade_default as n, MembershipRegistry_default as r, AccessController_default as t };
