import { expect } from "chai";

import { network } from "hardhat";

const { ethers } = await network.connect();

describe("Crowdfunding", async function () {
  it("creates campaigns and accepts contributions", async function () {
    const [creator, contributor] = await ethers.getSigners();
    const crowdfunding = await ethers.deployContract("Crowdfunding");

    await crowdfunding
      .connect(creator)
      .createCampaign(
        "Solar Village",
        "Install community solar panels.",
        ethers.parseEther("5"),
        14
      );

    const campaign = await crowdfunding.getCampaign(0);
    expect(campaign.creator).to.equal(creator.address);
    expect(campaign.title).to.equal("Solar Village");

    await crowdfunding.connect(contributor).contribute(0, {
      value: ethers.parseEther("1"),
    });

    const updatedCampaign = await crowdfunding.getCampaign(0);
    expect(updatedCampaign.amountRaised).to.equal(ethers.parseEther("1"));
  });

  it("lets the creator claim funds after a successful campaign", async function () {
    const [creator, contributor] = await ethers.getSigners();
    const crowdfunding = await ethers.deployContract("Crowdfunding");

    await crowdfunding
      .connect(creator)
      .createCampaign(
        "Water Project",
        "Build a clean water well.",
        ethers.parseEther("2"),
        1
      );

    await crowdfunding.connect(contributor).contribute(0, {
      value: ethers.parseEther("2"),
    });

    await ethers.provider.send("evm_increaseTime", [2 * 24 * 60 * 60]);
    await ethers.provider.send("evm_mine", []);

    await crowdfunding.connect(creator).claimFunds(0);

    const campaign = await crowdfunding.getCampaign(0);
    expect(campaign.claimed).to.equal(true);
  });

  it("allows contributors to refund when the goal is missed", async function () {
    const [, contributor] = await ethers.getSigners();
    const crowdfunding = await ethers.deployContract("Crowdfunding");

    await crowdfunding.createCampaign(
      "Open Library",
      "Fund a neighborhood reading space.",
      ethers.parseEther("3"),
      1
    );

    await crowdfunding.connect(contributor).contribute(0, {
      value: ethers.parseEther("1"),
    });

    await ethers.provider.send("evm_increaseTime", [2 * 24 * 60 * 60]);
    await ethers.provider.send("evm_mine", []);

    await crowdfunding.connect(contributor).refund(0);

    const contribution = await crowdfunding.contributions(0, contributor.address);
    expect(contribution).to.equal(0n);
  });
});
