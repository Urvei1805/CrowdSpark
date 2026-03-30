const connectWalletButton = document.querySelector("#connectWalletButton");
const walletStatus = document.querySelector("#walletStatus");
const contractStatus = document.querySelector("#contractStatus");
const campaignForm = document.querySelector("#campaignForm");
const campaignList = document.querySelector("#campaignList");
const toast = document.querySelector("#toast");

const abiResponse = await fetch("./config/abi.json");
const deploymentResponse = await fetch("./config/deployment.json").catch(() => null);

const contractAbi = await abiResponse.json();
const deployment = deploymentResponse ? await deploymentResponse.json() : { address: null };

let provider;
let signer;
let contract;

function showToast(message) {
  toast.textContent = message;
  toast.classList.remove("hidden");
  window.setTimeout(() => toast.classList.add("hidden"), 3400);
}

function formatEth(value) {
  return Number(ethers.formatEther(value)).toFixed(3);
}

function campaignStatus(campaign) {
  const now = Math.floor(Date.now() / 1000);
  if (campaign.claimed) return "Funds claimed";
  if (campaign.amountRaised >= campaign.goal && Number(campaign.deadline) > now) return "Goal reached";
  if (Number(campaign.deadline) <= now && campaign.amountRaised < campaign.goal) return "Refunds open";
  if (Number(campaign.deadline) <= now && campaign.amountRaised >= campaign.goal) return "Ready to claim";
  return "Active";
}

async function ensureContract() {
  if (!window.ethereum) {
    throw new Error("MetaMask is required to use this dApp.");
  }

  if (!deployment.address) {
    contractStatus.textContent = "Contract status: deploy the contract first";
    throw new Error("Run the local deployment before using the frontend.");
  }

  provider = new ethers.BrowserProvider(window.ethereum);
  signer = await provider.getSigner();
  contract = new ethers.Contract(deployment.address, contractAbi, signer);

  const walletAddress = await signer.getAddress();
  walletStatus.textContent = `Connected: ${walletAddress}`;
  contractStatus.textContent = `Contract status: loaded at ${deployment.address}`;
}

async function loadCampaigns() {
  campaignList.innerHTML = "";

  if (!contract) {
    campaignList.innerHTML = '<p class="muted-text">Connect your wallet to load campaigns.</p>';
    return;
  }

  const total = Number(await contract.campaignCount());

  if (total === 0) {
    campaignList.innerHTML = '<p class="muted-text">No campaigns yet. Create the first one.</p>';
    return;
  }

  for (let id = total - 1; id >= 0; id -= 1) {
    const campaign = await contract.getCampaign(id);
    campaignList.appendChild(renderCampaignCard(campaign));
  }
}

function renderCampaignCard(campaign) {
  const card = document.createElement("article");
  card.className = "campaign-card";

  const progress = campaign.goal === 0n ? 0 : (Number(campaign.amountRaised) / Number(campaign.goal)) * 100;

  card.innerHTML = `
    <div class="panel-heading">
      <div class="status-badge">${campaignStatus(campaign)}</div>
      <h3>${campaign.title}</h3>
      <p>${campaign.description}</p>
    </div>
    <div class="campaign-metrics">
      <div class="metric">
        <span class="metric-label">Raised</span>
        <strong>${formatEth(campaign.amountRaised)} ETH</strong>
      </div>
      <div class="metric">
        <span class="metric-label">Goal</span>
        <strong>${formatEth(campaign.goal)} ETH</strong>
      </div>
      <div class="metric">
        <span class="metric-label">Progress</span>
        <strong>${Math.min(progress, 100).toFixed(1)}%</strong>
      </div>
    </div>
    <p class="muted-text">Creator: ${campaign.creator}</p>
    <p class="muted-text">Deadline: ${new Date(Number(campaign.deadline) * 1000).toLocaleString()}</p>
    <div class="campaign-actions">
      <div class="contribute-row">
        <input type="number" min="0.001" step="0.001" placeholder="Amount in ETH" data-role="amount" />
        <button class="primary-button" data-action="contribute">Contribute</button>
      </div>
      <button class="secondary-button" data-action="claim">Claim Funds</button>
      <button class="secondary-button" data-action="refund">Request Refund</button>
    </div>
  `;

  card.querySelector('[data-action="contribute"]').addEventListener("click", async () => {
    const amountInput = card.querySelector('[data-role="amount"]');
    if (!amountInput.value) {
      showToast("Enter an ETH amount before contributing.");
      return;
    }

    try {
      const tx = await contract.contribute(campaign.id, {
        value: ethers.parseEther(amountInput.value),
      });
      showToast("Contribution submitted.");
      await tx.wait();
      await loadCampaigns();
    } catch (error) {
      showToast(error.reason ?? error.message);
    }
  });

  card.querySelector('[data-action="claim"]').addEventListener("click", async () => {
    try {
      const tx = await contract.claimFunds(campaign.id);
      showToast("Claim transaction submitted.");
      await tx.wait();
      await loadCampaigns();
    } catch (error) {
      showToast(error.reason ?? error.message);
    }
  });

  card.querySelector('[data-action="refund"]').addEventListener("click", async () => {
    try {
      const tx = await contract.refund(campaign.id);
      showToast("Refund transaction submitted.");
      await tx.wait();
      await loadCampaigns();
    } catch (error) {
      showToast(error.reason ?? error.message);
    }
  });

  return card;
}

connectWalletButton.addEventListener("click", async () => {
  try {
    await ensureContract();
    await loadCampaigns();
  } catch (error) {
    showToast(error.message);
  }
});

campaignForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!contract) {
    showToast("Connect MetaMask before creating a campaign.");
    return;
  }

  const title = document.querySelector("#title").value.trim();
  const description = document.querySelector("#description").value.trim();
  const goal = document.querySelector("#goal").value;
  const duration = document.querySelector("#duration").value;

  try {
    const tx = await contract.createCampaign(
      title,
      description,
      ethers.parseEther(goal),
      BigInt(duration)
    );
    showToast("Campaign creation submitted.");
    await tx.wait();
    campaignForm.reset();
    await loadCampaigns();
  } catch (error) {
    showToast(error.reason ?? error.message);
  }
});
