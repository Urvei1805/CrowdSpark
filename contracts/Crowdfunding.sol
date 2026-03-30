// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Crowdfunding {
  struct Campaign {
    uint256 id;
    address creator;
    string title;
    string description;
    uint256 goal;
    uint256 deadline;
    uint256 amountRaised;
    bool claimed;
  }

  uint256 public campaignCount;

  mapping(uint256 => Campaign) private campaigns;
  mapping(uint256 => mapping(address => uint256)) public contributions;

  event CampaignCreated(
    uint256 indexed campaignId,
    address indexed creator,
    string title,
    uint256 goal,
    uint256 deadline
  );
  event ContributionReceived(uint256 indexed campaignId, address indexed contributor, uint256 amount);
  event FundsClaimed(uint256 indexed campaignId, address indexed creator, uint256 amount);
  event Refunded(uint256 indexed campaignId, address indexed contributor, uint256 amount);

  error CampaignNotFound();
  error InvalidGoal();
  error InvalidDuration();
  error DeadlineReached();
  error DeadlineNotReached();
  error NoFundsSent();
  error NotCreator();
  error GoalNotMet();
  error FundsAlreadyClaimed();
  error NothingToRefund();
  error TransferFailed();

  function createCampaign(
    string calldata title,
    string calldata description,
    uint256 goal,
    uint256 durationInDays
  ) external returns (uint256 campaignId) {
    if (goal == 0) revert InvalidGoal();
    if (durationInDays == 0) revert InvalidDuration();

    campaignId = campaignCount;
    campaignCount += 1;

    campaigns[campaignId] = Campaign({
      id: campaignId,
      creator: msg.sender,
      title: title,
      description: description,
      goal: goal,
      deadline: block.timestamp + (durationInDays * 1 days),
      amountRaised: 0,
      claimed: false
    });

    emit CampaignCreated(campaignId, msg.sender, title, goal, campaigns[campaignId].deadline);
  }

  function contribute(uint256 campaignId) external payable {
    Campaign storage campaign = campaigns[campaignId];
    if (campaign.creator == address(0)) revert CampaignNotFound();
    if (block.timestamp >= campaign.deadline) revert DeadlineReached();
    if (msg.value == 0) revert NoFundsSent();

    campaign.amountRaised += msg.value;
    contributions[campaignId][msg.sender] += msg.value;

    emit ContributionReceived(campaignId, msg.sender, msg.value);
  }

  function claimFunds(uint256 campaignId) external {
    Campaign storage campaign = campaigns[campaignId];
    if (campaign.creator == address(0)) revert CampaignNotFound();
    if (msg.sender != campaign.creator) revert NotCreator();
    if (block.timestamp < campaign.deadline) revert DeadlineNotReached();
    if (campaign.amountRaised < campaign.goal) revert GoalNotMet();
    if (campaign.claimed) revert FundsAlreadyClaimed();

    campaign.claimed = true;
    uint256 payout = campaign.amountRaised;

    (bool sent, ) = payable(campaign.creator).call{value: payout}("");
    if (!sent) revert TransferFailed();

    emit FundsClaimed(campaignId, campaign.creator, payout);
  }

  function refund(uint256 campaignId) external {
    Campaign storage campaign = campaigns[campaignId];
    if (campaign.creator == address(0)) revert CampaignNotFound();
    if (block.timestamp < campaign.deadline) revert DeadlineNotReached();
    if (campaign.amountRaised >= campaign.goal) revert GoalNotMet();

    uint256 contributedAmount = contributions[campaignId][msg.sender];
    if (contributedAmount == 0) revert NothingToRefund();

    contributions[campaignId][msg.sender] = 0;

    (bool sent, ) = payable(msg.sender).call{value: contributedAmount}("");
    if (!sent) revert TransferFailed();

    emit Refunded(campaignId, msg.sender, contributedAmount);
  }

  function getCampaign(uint256 campaignId) external view returns (Campaign memory) {
    Campaign memory campaign = campaigns[campaignId];
    if (campaign.creator == address(0)) revert CampaignNotFound();
    return campaign;
  }
}
