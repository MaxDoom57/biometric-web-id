const hre = require("hardhat");

async function main() {
    const DIDRegistry = await hre.ethers.getContractFactory("DIDRegistry");
    const didRegistry = await DIDRegistry.deploy();
    await didRegistry.waitForDeployment();

    console.log("DIDRegistry deployed to:", didRegistry.target);

    const ConsentRegistry = await hre.ethers.getContractFactory("ConsentRegistry");
    const consentRegistry = await ConsentRegistry.deploy();
    await consentRegistry.waitForDeployment();

    console.log("ConsentRegistry deployed to:", consentRegistry.target);

    const fs = require("fs");
    const addresses = {
        DIDRegistry: didRegistry.target,
        ConsentRegistry: consentRegistry.target
    };
    fs.writeFileSync("deployed_addresses.json", JSON.stringify(addresses, null, 2));
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
