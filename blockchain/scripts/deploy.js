async function main() {
    const DIDRegistry = await ethers.getContractFactory("DIDRegistry");
    const didRegistry = await DIDRegistry.deploy();

    if (didRegistry.waitForDeployment) {
        await didRegistry.waitForDeployment();
    } else {
        await didRegistry.deployed();
    }

    const didAddress = didRegistry.target || didRegistry.address;
    console.log("DIDRegistry:", didAddress);

    const ConsentRegistry = await ethers.getContractFactory("ConsentRegistry");
    const consentRegistry = await ConsentRegistry.deploy();

    if (consentRegistry.waitForDeployment) {
        await consentRegistry.waitForDeployment();
    } else {
        await consentRegistry.deployed();
    }

    const consentAddress = consentRegistry.target || consentRegistry.address;
    console.log("ConsentRegistry:", consentAddress);

    const ActivityLog = await ethers.getContractFactory("ActivityLog");
    const activityLog = await ActivityLog.deploy();

    if (activityLog.waitForDeployment) {
        await activityLog.waitForDeployment();
    } else {
        await activityLog.deployed();
    }

    const activityAddress = activityLog.target || activityLog.address;
    console.log("ActivityLog:", activityAddress);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
