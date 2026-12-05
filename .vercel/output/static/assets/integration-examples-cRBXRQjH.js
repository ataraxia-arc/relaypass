import{a as e,s as t}from"./deployment-BgNftrs7.js";var n=e.controller.address??`0x3Ddf48999F26C7Da9caBC37658601ab6e90fB4c8`,r=`interface IAccessController {
    function hasAccess(address member, uint256 passId, bytes32 permissionId) external view returns (bool);
}

IAccessController constant ACCESS = IAccessController(${n});
uint256 constant FOUNDERS = 1;
bytes32 constant PREMIUM = ${t};

function enterPremium() external {
    require(ACCESS.hasAccess(msg.sender, FOUNDERS, PREMIUM), "EtherPass: access denied");
}`,i=`import { createPublicClient, http } from "viem";
import { sepolia } from "viem/chains";
import accessControllerAbi from "./AccessController.json";

const client = createPublicClient({ chain: sepolia, transport: http() });
const allowed = await client.readContract({
  address: "${n}",
  abi: accessControllerAbi,
  functionName: "hasAccess",
  args: [member, 1n, "${t}"],
});
if (!allowed) throw new Error("This wallet is not authorized.");`,a=`const allowed = await publicClient.readContract({
  address: "${n}",
  abi: accessControllerAbi,
  functionName: "hasAccess",
  args: [address, 1n, "${t}"],
});`;export{r as n,i as r,a as t};