const hre = require("hardhat");

async function main() {
    console.log("Deploying ConsentRegistry contract...");

    // Get the contract factory
    const ConsentRegistry = await hre.ethers.getContractFactory("ConsentRegistry");

    // Deploy the contract
    const consentRegistry = await ConsentRegistry.deploy();

    await consentRegistry.waitForDeployment();

    const address = await consentRegistry.getAddress();

    console.log("ConsentRegistry deployed to:", address);
    console.log("\nUpdate the following in your frontend config:");
    console.log(`CONSENT_REGISTRY: '${address}'`);

    // Test the contract
    console.log("\nTesting contract...");

    const [owner, verifier] = await hre.ethers.getSigners();

    // Grant a test consent
    const tx = await consentRegistry.grantConsent(
        verifier.address,
        ["name", "email"],
        Math.floor(Date.now() / 1000) + (365 * 24 * 60 * 60), // 1 year
        "Test consent"
    );

    await tx.wait();
    console.log("Test consent granted");

    // Verify consent
    const consent = await consentRegistry.getConsent(owner.address, verifier.address);
    console.log("Consent fields:", consent.fields);
    console.log("Consent purpose:", consent.purpose);
    console.log("Consent active:", consent.isActive);

    console.log("\nDeployment complete!");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
