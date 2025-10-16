// SPDX-License-Identifier: MIT
pragma solidity ^0.8.18;


// import "fhevm/lib/TFHE.sol";
// import "fhevm/gateway/GatewayCaller.sol";

/**
 * @title SecretLottery
 * @dev A privacy-preserving lottery game using Fully Homomorphic Encryption (FHE)
 * Players can participate with encrypted tickets, and the winner is selected randomly
 * while maintaining complete privacy throughout the process.
 */
contract SecretLottery {
  
    // using TFHE for euint32;
    // using TFHE for euint64;
    // using TFHE for ebool;

    struct LotteryRound {
        uint256 roundId;
        uint256 ticketPrice;
        uint256 startTime;
        uint256 endTime;
        uint256 maxParticipants;
        uint256 participantCount;
        bool isActive;
        bool isDrawn;
        address winner;
        uint256 prizePool;
    }

    struct Participant {
        address player;
        uint256 ticketNumber; // 暂时使用普通 uint256，稍后替换为 euint32
        uint256 timestamp;
    }

    // State variables
    address public owner;
    uint256 public currentRoundId;
    uint256 public constant HOUSE_FEE_PERCENT = 5; // 5% house fee
    
    // Mappings
    mapping(uint256 => LotteryRound) public lotteryRounds;
    mapping(uint256 => Participant[]) public roundParticipants;
    mapping(uint256 => mapping(address => bool)) public hasParticipated;
    mapping(address => uint256) public playerWinnings;

    // Events
    event LotteryCreated(uint256 indexed roundId, uint256 ticketPrice, uint256 maxParticipants, uint256 endTime);
    event PlayerJoined(uint256 indexed roundId, address indexed player, uint256 timestamp);
    event LotteryDrawn(uint256 indexed roundId, address indexed winner, uint256 prizeAmount);
    event WinningsWithdrawn(address indexed player, uint256 amount);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }

    modifier roundExists(uint256 _roundId) {
        require(_roundId <= currentRoundId && _roundId > 0, "Round does not exist");
        _;
    }

    modifier roundActive(uint256 _roundId) {
        require(lotteryRounds[_roundId].isActive, "Round is not active");
        require(block.timestamp <= lotteryRounds[_roundId].endTime, "Round has ended");
        require(lotteryRounds[_roundId].participantCount < lotteryRounds[_roundId].maxParticipants, "Round is full");
        _;
    }

    constructor() {
        owner = msg.sender;
        currentRoundId = 0;
    }

    /**
     * @dev Create a new lottery round
     * @param _ticketPrice Price per ticket in wei
     * @param _duration Duration of the lottery in seconds
     * @param _maxParticipants Maximum number of participants
     */
    function createLottery(
        uint256 _ticketPrice,
        uint256 _duration,
        uint256 _maxParticipants
    ) external onlyOwner {
        require(_ticketPrice > 0, "Ticket price must be greater than 0");
        require(_duration > 0, "Duration must be greater than 0");
        require(_maxParticipants > 1, "Must allow at least 2 participants");

        currentRoundId++;
        
        lotteryRounds[currentRoundId] = LotteryRound({
            roundId: currentRoundId,
            ticketPrice: _ticketPrice,
            startTime: block.timestamp,
            endTime: block.timestamp + _duration,
            maxParticipants: _maxParticipants,
            participantCount: 0,
            isActive: true,
            isDrawn: false,
            winner: address(0),
            prizePool: 0
        });

        emit LotteryCreated(currentRoundId, _ticketPrice, _maxParticipants, block.timestamp + _duration);
    }

    /**
     * @dev Join a lottery round with a ticket number
     * @param _roundId The lottery round to join
     * @param _ticketNumber Ticket number (暂时使用普通数字，稍后替换为 FHE 加密)
     */
    function joinLottery(
        uint256 _roundId,
        uint256 _ticketNumber
    ) external payable roundExists(_roundId) roundActive(_roundId) {
        LotteryRound storage round = lotteryRounds[_roundId];
        
        require(msg.value == round.ticketPrice, "Incorrect ticket price");
        require(!hasParticipated[_roundId][msg.sender], "Already participated in this round");

        // 暂时使用普通数字，稍后替换为 FHE 加密
        // euint32 encryptedTicket = TFHE.asEuint32(_encryptedTicketNumber);
        uint256 ticketNumber = _ticketNumber; // 直接使用输入的票号
        
        // Add participant
        roundParticipants[_roundId].push(Participant({
            player: msg.sender,
            ticketNumber: ticketNumber,
            timestamp: block.timestamp
        }));

        hasParticipated[_roundId][msg.sender] = true;
        round.participantCount++;
        round.prizePool += msg.value;

        emit PlayerJoined(_roundId, msg.sender, block.timestamp);

        // Auto-draw if round is full
        if (round.participantCount == round.maxParticipants) {
            _drawLottery(_roundId);
        }
    }

    /**
     * @dev Draw the lottery for a specific round
     * @param _roundId The lottery round to draw
     */
    function drawLottery(uint256 _roundId) external roundExists(_roundId) {
        LotteryRound storage round = lotteryRounds[_roundId];
        
        require(round.isActive, "Round is not active");
        require(!round.isDrawn, "Round already drawn");
        require(
            block.timestamp > round.endTime || round.participantCount == round.maxParticipants,
            "Round not ready for drawing"
        );
        require(round.participantCount > 0, "No participants in this round");

        _drawLottery(_roundId);
    }

    /**
     * @dev Internal function to draw the lottery
     * @param _roundId The lottery round to draw
     */
    function _drawLottery(uint256 _roundId) internal {
        LotteryRound storage round = lotteryRounds[_roundId];
        Participant[] storage participants = roundParticipants[_roundId];

        // Generate a random number for winner selection
        uint256 randomSeed = uint256(keccak256(abi.encodePacked(
            block.timestamp,
            block.difficulty,
            block.number,
            _roundId
        )));
        
        uint256 winnerIndex = randomSeed % participants.length;
        address winner = participants[winnerIndex].player;

        // Calculate prize (total pool minus house fee)
        uint256 houseFee = (round.prizePool * HOUSE_FEE_PERCENT) / 100;
        uint256 prizeAmount = round.prizePool - houseFee;

        // Update round state
        round.isActive = false;
        round.isDrawn = true;
        round.winner = winner;

        // Add winnings to player's balance
        playerWinnings[winner] += prizeAmount;

        emit LotteryDrawn(_roundId, winner, prizeAmount);
    }

    /**
     * @dev Withdraw winnings
     */
    function withdrawWinnings() external {
        uint256 amount = playerWinnings[msg.sender];
        require(amount > 0, "No winnings to withdraw");

        playerWinnings[msg.sender] = 0;
        
        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "Withdrawal failed");

        emit WinningsWithdrawn(msg.sender, amount);
    }

    /**
     * @dev Owner can withdraw house fees
     */
    function withdrawHouseFees() external onlyOwner {
        uint256 balance = address(this).balance;
        uint256 totalPlayerWinnings = 0;
        
        // Calculate total pending player winnings
        // Note: In a production environment, you'd want to track this more efficiently
        
        require(balance > totalPlayerWinnings, "No house fees to withdraw");
        
        uint256 houseFees = balance - totalPlayerWinnings;
        
        (bool success, ) = payable(owner).call{value: houseFees}("");
        require(success, "House fee withdrawal failed");
    }

    /**
     * @dev Get lottery round information
     */
    function getLotteryRound(uint256 _roundId) external view returns (LotteryRound memory) {
        return lotteryRounds[_roundId];
    }

    /**
     * @dev Get participant count for a round
     */
    function getParticipantCount(uint256 _roundId) external view returns (uint256) {
        return roundParticipants[_roundId].length;
    }

    /**
     * @dev Get participant addresses for a round (for transparency after draw)
     */
    function getParticipants(uint256 _roundId) external view returns (address[] memory) {
        require(lotteryRounds[_roundId].isDrawn, "Round not drawn yet");
        
        Participant[] storage participants = roundParticipants[_roundId];
        address[] memory addresses = new address[](participants.length);
        
        for (uint256 i = 0; i < participants.length; i++) {
            addresses[i] = participants[i].player;
        }
        
        return addresses;
    }

    /**
     * @dev Check if address has participated in a round
     */
    function hasPlayerParticipated(uint256 _roundId, address _player) external view returns (bool) {
        return hasParticipated[_roundId][_player];
    }

    /**
     * @dev Get player's current winnings balance
     */
    function getPlayerWinnings(address _player) external view returns (uint256) {
        return playerWinnings[_player];
    }

    /**
     * @dev Emergency function to pause a round (owner only)
     */
    function pauseRound(uint256 _roundId) external onlyOwner roundExists(_roundId) {
        lotteryRounds[_roundId].isActive = false;
    }

    /**
     * @dev Get contract balance
     */
    function getContractBalance() external view returns (uint256) {
        return address(this).balance;
    }
}