// Smart Contract Configuration
const CONTRACT_ADDRESS = '0x6E4eff7e0eac21268188841F46255582C1A5DD72'; // Deployed on Sepolia
const CONTRACT_ABI = [
    "function owner() view returns (address)",
    "function currentRoundId() view returns (uint256)",
    "function HOUSE_FEE_PERCENT() view returns (uint256)",
    "function createLottery(uint256 _ticketPrice, uint256 _duration, uint256 _maxParticipants)",
    "function joinLottery(uint256 _roundId, uint256 _ticketNumber) payable",
    "function drawLottery(uint256 _roundId)",
    "function withdrawWinnings()",
    "function withdrawHouseFees()",
    "function getLotteryRound(uint256 _roundId) view returns (tuple(uint256 roundId, uint256 ticketPrice, uint256 startTime, uint256 endTime, uint256 maxParticipants, uint256 participantCount, bool isActive, bool isDrawn, address winner, uint256 prizePool))",
    "function getParticipantCount(uint256 _roundId) view returns (uint256)",
    "function roundParticipants(uint256, uint256) view returns (tuple(address player, uint256 ticketNumber, uint256 timestamp))",
    "event LotteryCreated(uint256 indexed roundId, uint256 ticketPrice, uint256 maxParticipants, uint256 endTime)",
    "event PlayerJoined(uint256 indexed roundId, address indexed player, uint256 timestamp)",
    "event LotteryDrawn(uint256 indexed roundId, address indexed winner, uint256 prizeAmount)",
    "event WinningsWithdrawn(address indexed player, uint256 amount)"
];

// Global Variables
let provider;
let signer;
let contract;
let userAccount;

// Initialize Application
async function initializeApp() {
    // Check if wallet is already connected
    if (typeof window.ethereum !== 'undefined') {
        try {
            const accounts = await window.ethereum.request({ method: 'eth_accounts' });
            if (accounts.length > 0) {
                await connectWallet();
            }
        } catch (error) {
            console.error('Error checking wallet connection:', error);
        }
    }
    
    // Listen for account changes
    if (window.ethereum) {
        window.ethereum.on('accountsChanged', (accounts) => {
            if (accounts.length === 0) {
                disconnectWallet();
            } else {
                connectWallet();
            }
        });
        
        window.ethereum.on('chainChanged', () => {
            window.location.reload();
        });
    }
}

// Initialize Application
document.addEventListener('DOMContentLoaded', async () => {
    await initializeApp();
    setupEventListeners();
    setupNavigation();
});

// Setup Event Listeners
function setupEventListeners() {
    // Wallet connection
    document.getElementById('connectWallet').addEventListener('click', connectWallet);
    document.getElementById('disconnectWallet').addEventListener('click', disconnectWallet);
    
    // Form submissions
    document.getElementById('createLotteryForm').addEventListener('submit', createLottery);
    document.getElementById('joinLotteryBtn').addEventListener('click', joinLottery);
    document.getElementById('selectedRound').addEventListener('change', onLotterySelect);
    
    // History tabs
    document.querySelectorAll('.tab-btn').forEach(tab => {
        tab.addEventListener('click', (e) => switchHistoryTab(e.target.dataset.tab));
    });
}

// Setup Navigation
function setupNavigation() {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            const tab = e.currentTarget.dataset.tab;
            switchTab(tab);
        });
    });
}

// Connect Wallet
async function connectWallet() {
    try {
        if (typeof window.ethereum !== 'undefined') {
            showLoading('Connecting to wallet...');
            
            await window.ethereum.request({ method: 'eth_requestAccounts' });
            provider = new ethers.providers.Web3Provider(window.ethereum);
            signer = provider.getSigner();
            userAccount = await signer.getAddress();
            
            // Check network
            const network = await provider.getNetwork();
            if (network.chainId !== 11155111) { // Sepolia chainId
                showMessage('Please switch to Sepolia network', 'warning');
                hideLoading();
                return;
            }
            
            contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
            
            updateWalletUI();
            await loadHomeData();
            showMessage('Wallet connected successfully!', 'success');
            
        } else {
            showMessage('Please install MetaMask!', 'error');
        }
    } catch (error) {
        console.error('Error connecting wallet:', error);
        showMessage('Failed to connect wallet', 'error');
    } finally {
        hideLoading();
    }
}

// Disconnect Wallet
function disconnectWallet() {
    provider = null;
    signer = null;
    contract = null;
    userAccount = null;
    
    document.getElementById('connectWallet').style.display = 'block';
    document.getElementById('walletInfo').style.display = 'none';
    
    showMessage('Wallet disconnected', 'info');
}

// Update Wallet UI
async function updateWalletUI() {
    if (userAccount) {
        const balance = await provider.getBalance(userAccount);
        const balanceInEth = ethers.utils.formatEther(balance);
        
        document.getElementById('walletAddress').textContent = 
            `${userAccount.slice(0, 6)}...${userAccount.slice(-4)}`;
        document.getElementById('walletBalance').textContent = 
            `${parseFloat(balanceInEth).toFixed(4)} ETH`;
        
        document.getElementById('connectWallet').style.display = 'none';
        document.getElementById('walletInfo').style.display = 'block';
    }
}

// Create Lottery
async function createLottery(event) {
    event.preventDefault();
    
    if (!contract) {
        showMessage('Please connect your wallet first', 'warning');
        return;
    }
    
    try {
        const ticketPrice = document.getElementById('ticketPrice')?.value;
        const durationHours = document.getElementById('duration')?.value;
        const maxParticipants = document.getElementById('maxParticipants')?.value;
        
        if (!ticketPrice || !durationHours || !maxParticipants) {
            showMessage('Please fill in all required fields', 'warning');
            return;
        }
        
        showLoading('Creating lottery...');
        
        const ticketPriceWei = ethers.utils.parseEther(ticketPrice);
        const durationSeconds = parseInt(durationHours, 10) * 3600;
        
        const tx = await contract.createLottery(ticketPriceWei, durationSeconds, maxParticipants);
        
        await tx.wait();
        
        showMessage('Lottery created successfully!', 'success');
        document.getElementById('createLotteryForm').reset();
        await loadHomeData();
        await loadActiveLotteries();
        
    } catch (error) {
        console.error('Error creating lottery:', error);
        showMessage('Failed to create lottery', 'error');
    } finally {
        hideLoading();
    }
}

// Join Lottery
async function joinLottery() {
    if (!contract) {
        showMessage('Please connect your wallet first', 'warning');
        return;
    }
    
    try {
        const roundId = document.getElementById('selectedRound').value;
        const luckyNumber = document.getElementById('ticketNumber').value;
        
        if (!roundId || !luckyNumber) {
            showMessage('Please select lottery and enter lucky number', 'warning');
            return;
        }
        
        if (luckyNumber < 1 || luckyNumber > 999999) {
            showMessage('Lucky number must be between 1 and 999999', 'warning');
            return;
        }
        
        showLoading('Joining lottery...');
        
        const lotteryInfo = await contract.getLotteryRound(roundId);
        const entryFee = lotteryInfo.ticketPrice;
        
        const tx = await contract.joinLottery(roundId, luckyNumber, {
            value: entryFee,
            gasLimit: 300000
        });
        
        await tx.wait();
        
        showMessage('Successfully joined lottery!', 'success');
        document.getElementById('ticketNumber').value = '';
        await loadActiveLotteries();
        
    } catch (error) {
        console.error('Error joining lottery:', error);
        showMessage('Failed to join lottery', 'error');
    } finally {
        hideLoading();
    }
}

// Load Home Data
async function loadHomeData() {
    if (!contract) return;
    
    try {
        const currentRoundId = await contract.currentRoundId();
        let totalPrizePool = 0;
        let totalParticipants = 0;
        let activeLotteries = 0;
        
        for (let i = 1; i <= currentRoundId; i++) {
            try {
                const lottery = await contract.getLotteryRound(i);
                if (lottery.isActive) {
                    activeLotteries++;
                    totalPrizePool += parseFloat(ethers.utils.formatEther(lottery.prizePool));
                    totalParticipants += lottery.participantCount.toNumber();
                }
            } catch (error) {
                console.error(`Error loading lottery ${i}:`, error);
            }
        }
        
        const totalPrizeEl = document.getElementById('displayPrizePool');
        const participantsEl = document.getElementById('displayParticipants');
        const activeRoundsEl = document.getElementById('activeRounds');
        const totalRoundsEl = document.getElementById('totalRounds');

        if (totalPrizeEl) totalPrizeEl.textContent = `${totalPrizePool.toFixed(3)} ETH`;
        if (participantsEl) participantsEl.textContent = totalParticipants;
        if (activeRoundsEl) activeRoundsEl.textContent = activeLotteries;
        if (totalRoundsEl) totalRoundsEl.textContent = currentRoundId.toString();
        
        await loadActiveLotteries();
        
    } catch (error) {
        console.error('Error loading home data:', error);
        showMessage('加载首页数据失败，请稍后重试', 'error');
    }
}

// Load Active Lotteries
async function loadActiveLotteries() {
    if (!contract) return;
    
    try {
        const currentRoundId = await contract.currentRoundId();
        const activeLotteryList = document.getElementById('activeLotteryList');
        const lotterySelect = document.getElementById('selectedRound');
        
        activeLotteryList.innerHTML = '';
        lotterySelect.innerHTML = '<option value="">Select a lottery to join...</option>';
        
        for (let i = 1; i <= currentRoundId; i++) {
            try {
                const lottery = await contract.getLotteryRound(i);
                if (lottery.isActive) {
                    const lotteryCard = createLotteryCard(lottery);
                    // 点击卡片跳转到参与页面并预选轮次
                    lotteryCard.style.cursor = 'pointer';
                    lotteryCard.addEventListener('click', () => {
                        switchTab('join');
                        lotterySelect.value = i.toString();
                        onLotterySelect();
                    });
                    activeLotteryList.appendChild(lotteryCard);
                    
                    const option = document.createElement('option');
                    option.value = i;
                    option.textContent = `Round ${i} - ${ethers.utils.formatEther(lottery.ticketPrice)} ETH`;
                    lotterySelect.appendChild(option);
                }
            } catch (error) {
                console.error(`Error loading lottery ${i}:`, error);
            }
        }
        
    } catch (error) {
        console.error('Error loading active lotteries:', error);
    }
}

// Load History Data
async function loadHistoryData() {
    if (!contract) return;
    
    try {
        const currentRoundId = await contract.currentRoundId();
        const completedLotteryList = document.getElementById('completedLotteryList');
        
        completedLotteryList.innerHTML = '';
        
        for (let i = 1; i <= currentRoundId; i++) {
            try {
                const lottery = await contract.getLotteryRound(i);
                if (lottery.isDrawn) {
                    const lotteryCard = createLotteryCard(lottery, true);
                    completedLotteryList.appendChild(lotteryCard);
                }
            } catch (error) {
                console.error(`Error loading lottery ${i}:`, error);
            }
        }
        
    } catch (error) {
        console.error('Error loading history data:', error);
    }
}

// Load Winnings Data
async function loadWinningsData() {
    if (!contract || !userAccount) return;
    
    try {
        const currentRoundId = await contract.currentRoundId();
        const winningsList = document.getElementById('winningsList');
        
        winningsList.innerHTML = '';
        
        for (let i = 1; i <= currentRoundId; i++) {
            try {
                const lottery = await contract.getLotteryRound(i);
                if (lottery.isDrawn && lottery.winner.toLowerCase() === userAccount.toLowerCase()) {
                    const winningCard = createWinningCard(lottery);
                    winningsList.appendChild(winningCard);
                }
            } catch (error) {
                console.error(`Error loading lottery ${i}:`, error);
            }
        }
        
        if (winningsList.children.length === 0) {
            winningsList.innerHTML = '<p class="no-data">No winnings found</p>';
        }
        
    } catch (error) {
        console.error('Error loading winnings data:', error);
    }
}

// Create Lottery Card
function createLotteryCard(lottery, isCompleted = false) {
    const card = document.createElement('div');
    card.className = 'lottery-card';
    
    const statusClass = isCompleted ? 'completed' : 'active';
    const statusText = isCompleted ? 'Completed' : 'Active';
    
    card.innerHTML = `
        <div class="card-header">
            <h3>Round ${lottery.roundId}</h3>
            <span class="status ${statusClass}">${statusText}</span>
        </div>
        <div class="card-body">
            <div class="info-row">
                <span>Ticket Price:</span>
                <span>${ethers.utils.formatEther(lottery.ticketPrice)} ETH</span>
            </div>
            <div class="info-row">
                <span>Prize Pool:</span>
                <span>${ethers.utils.formatEther(lottery.prizePool)} ETH</span>
            </div>
            <div class="info-row">
                <span>Participants:</span>
                <span>${lottery.participantCount}/${lottery.maxParticipants}</span>
            </div>
            ${isCompleted ? `
                <div class="info-row">
                    <span>Winner:</span>
                    <span>${lottery.winner.slice(0, 6)}...${lottery.winner.slice(-4)}</span>
                </div>
            ` : ''}
        </div>
        ${isCompleted && lottery.winner.toLowerCase() === userAccount?.toLowerCase() ? `
            <div class="card-footer">
                <button class="btn btn-success btn-sm" onclick="withdrawWinnings(${lottery.roundId})">
                    <i class="fas fa-coins"></i>
                    Withdraw Winnings
                </button>
            </div>
        ` : ''}
    `;
    
    return card;
}

// Create Winning Card
function createWinningCard(lottery) {
    const card = document.createElement('div');
    card.className = 'winning-card';
    
    card.innerHTML = `
        <div class="winning-header">
            <i class="fas fa-trophy"></i>
            <h3>Round ${lottery.roundId} Winner!</h3>
        </div>
        <div class="winning-body">
            <div class="prize-amount">${ethers.utils.formatEther(lottery.prizePool)} ETH</div>
            <div class="winning-details">
                <p>Ends: ${new Date(lottery.endTime * 1000).toLocaleDateString()}</p>
            </div>
            <button class="btn btn-success" onclick="withdrawWinnings()">
                <i class="fas fa-coins"></i>
                Withdraw Winnings
            </button>
        </div>
    `;
    
    return card;
}

// Withdraw Winnings
async function withdrawWinnings() {
    if (!contract) {
        showMessage('Please connect your wallet first', 'warning');
        return;
    }
    
    try {
        showLoading('Withdrawing winnings...');
        
        const tx = await contract.withdrawWinnings({
            gasLimit: 200000
        });
        
        await tx.wait();
        
        showMessage('Winnings withdrawn successfully!', 'success');
        await updateWalletUI();
        await loadWinningsData();
        
    } catch (error) {
        console.error('Error withdrawing winnings:', error);
        showMessage('Failed to withdraw winnings', 'error');
    } finally {
        hideLoading();
    }
}

// Switch Tab
function switchTab(tabName) {
    // Update navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    
    // Update content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    const sectionId = tabName === 'join' ? 'participate' : tabName;
    document.getElementById(sectionId).classList.add('active');
    
    // Load data for specific tabs
    if (tabName === 'home') {
        loadHomeData();
    } else if (tabName === 'join') {
        loadActiveLotteries();
    } else if (tabName === 'history') {
        loadHistoryData();
        loadWinningsData();
    }
}

// Switch History Tab
function switchHistoryTab(historyType) {
    document.querySelectorAll('.tab-btn').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelector(`[data-history="${historyType}"]`).classList.add('active');
    
    document.querySelectorAll('.history-content').forEach(content => {
        content.classList.remove('active');
    });
    
    if (historyType === 'completed') {
        document.getElementById('completedHistory').classList.add('active');
        loadHistoryData();
    } else if (historyType === 'winnings') {
        document.getElementById('winningsHistory').classList.add('active');
        loadWinningsData();
    }
}

// On Lottery Select
async function onLotterySelect() {
    const roundId = document.getElementById('selectedRound').value;
    const joinForm = document.getElementById('participateForm');
    
    if (!roundId) {
        joinForm.classList.add('hidden');
        return;
    }
    
    try {
        const lottery = await contract.getLotteryRound(roundId);
        
        document.getElementById('displayTicketPrice').textContent = 
            `${ethers.utils.formatEther(lottery.ticketPrice)} ETH`;
        document.getElementById('displayPrizePool').textContent = 
            `${ethers.utils.formatEther(lottery.prizePool)} ETH`;
        document.getElementById('displayParticipants').textContent = 
            lottery.participantCount.toString();
        document.getElementById('displayMaxParticipants').textContent = 
            lottery.maxParticipants.toString();
        const endTimeEl = document.getElementById('displayEndTime');
        if (endTimeEl) endTimeEl.textContent = new Date(lottery.endTime * 1000).toLocaleString();
        
        joinForm.classList.remove('hidden');
        
    } catch (error) {
        console.error('Error loading lottery details:', error);
        showMessage('Failed to load lottery details', 'error');
    }
}

// Show Loading
function showLoading(message = 'Processing...') {
    const overlay = document.getElementById('loadingModal');
    const text = document.getElementById('loadingText');
    text.textContent = message;
    overlay.style.display = 'flex';
}

// Hide Loading
function hideLoading() {
    document.getElementById('loadingModal').style.display = 'none';
}

// Show Message
function showMessage(message, type = 'info') {
    const toast = document.getElementById('messageToast');
    const messageSpan = document.getElementById('toastMessage');
    const closeBtn = document.getElementById('closeToast');

    if (!toast || !messageSpan) return;

    messageSpan.textContent = message;
    toast.classList.remove('hidden');

    if (closeBtn) {
        closeBtn.onclick = () => {
            toast.classList.add('hidden');
        };
    }

    setTimeout(() => {
        toast.classList.add('hidden');
    }, 5000);
}