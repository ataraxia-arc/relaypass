import { PREMIUM_GENERATION_ID } from "../contracts/ids";
import { publicDeployment } from "../config/deployment";

const controller = publicDeployment.controller.address ?? "0x3Ddf48999F26C7Da9caBC37658601ab6e90fB4c8";

export const SOLIDITY_EXAMPLE = `interface IAccessController {
    function hasAccess(address member, uint256 passId, bytes32 permissionId) external view returns (bool);
}

IAccessController constant ACCESS = IAccessController(${controller});
uint256 constant FOUNDERS = 1;
bytes32 constant PREMIUM = ${PREMIUM_GENERATION_ID};

function enterPremium() external {
    require(ACCESS.hasAccess(msg.sender, FOUNDERS, PREMIUM), "RelayPass: access denied");
}`;

export const TYPESCRIPT_EXAMPLE = `import { createPublicClient, http } from "viem";
import { sepolia } from "viem/chains";
import accessControllerAbi from "./AccessController.json";

const client = createPublicClient({ chain: sepolia, transport: http() });
const allowed = await client.readContract({
  address: "${controller}",
  abi: accessControllerAbi,
  functionName: "hasAccess",
  args: [member, 1n, "${PREMIUM_GENERATION_ID}"],
});
if (!allowed) throw new Error("This wallet is not authorized.");`;

export const REACT_EXAMPLE = `const allowed = await publicClient.readContract({
  address: "${controller}",
  abi: accessControllerAbi,
  functionName: "hasAccess",
  args: [address, 1n, "${PREMIUM_GENERATION_ID}"],
});`;
