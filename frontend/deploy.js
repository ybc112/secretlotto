// 部署脚本 - 用于部署 SecretLottery 合约并更新前端配置
const { ethers } = require('hardhat');
const fs = require('fs');
const path = require('path');

async function main() {
    console.log('开始部署 SecretLottery 合约...');

    // 获取部署账户
    const [deployer] = await ethers.getSigners();
    console.log('部署账户:', deployer.address);
    console.log('账户余额:', ethers.utils.formatEther(await deployer.getBalance()), 'ETH');

    // 部署合约
    const SecretLottery = await ethers.getContractFactory('SecretLottery');
    console.log('正在部署合约...');
    
    const secretLottery = await SecretLottery.deploy();
    await secretLottery.deployed();

    console.log('✅ SecretLottery 合约部署成功!');
    console.log('合约地址:', secretLottery.address);
    console.log('部署交易哈希:', secretLottery.deployTransaction.hash);

    // 等待几个区块确认
    console.log('等待区块确认...');
    await secretLottery.deployTransaction.wait(2);

    // 验证合约部署
    console.log('验证合约部署...');
    const owner = await secretLottery.owner();
    const currentRoundId = await secretLottery.currentRoundId();
    const houseFeePercent = await secretLottery.HOUSE_FEE_PERCENT();

    console.log('合约所有者:', owner);
    console.log('当前轮次ID:', currentRoundId.toString());
    console.log('平台手续费:', houseFeePercent.toString() + '%');

    // 更新前端配置文件
    await updateFrontendConfig(secretLottery.address);

    // 保存部署信息
    await saveDeploymentInfo(secretLottery);

    console.log('\n🎉 部署完成! 现在可以启动前端应用了。');
    console.log('前端文件位置: ./frontend/');
    console.log('使用浏览器打开 frontend/index.html 即可使用应用');
}

// 更新前端配置文件
async function updateFrontendConfig(contractAddress) {
    try {
        const configPath = path.join(__dirname, 'contract-config.js');
        let configContent = fs.readFileSync(configPath, 'utf8');
        
        // 更新合约地址
        configContent = configContent.replace(
            /export const CONTRACT_ADDRESS = '';/,
            `export const CONTRACT_ADDRESS = '${contractAddress}';`
        );
        
        fs.writeFileSync(configPath, configContent);
        console.log('✅ 前端配置文件已更新');
        
        // 同时更新 app.js 中的地址
        const appJsPath = path.join(__dirname, 'app.js');
        let appJsContent = fs.readFileSync(appJsPath, 'utf8');
        
        appJsContent = appJsContent.replace(
            /const CONTRACT_ADDRESS = '';/,
            `const CONTRACT_ADDRESS = '${contractAddress}';`
        );
        
        fs.writeFileSync(appJsPath, appJsContent);
        console.log('✅ app.js 配置已更新');
        
    } catch (error) {
        console.error('❌ 更新前端配置失败:', error.message);
    }
}

// 保存部署信息
async function saveDeploymentInfo(contract) {
    const network = await ethers.provider.getNetwork();
    const deploymentInfo = {
        contractAddress: contract.address,
        deploymentTransaction: contract.deployTransaction.hash,
        deployer: contract.deployTransaction.from,
        network: {
            name: network.name,
            chainId: network.chainId
        },
        deploymentTime: new Date().toISOString(),
        blockNumber: contract.deployTransaction.blockNumber
    };

    const deploymentPath = path.join(__dirname, '..', 'deployment.json');
    fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));
    console.log('✅ 部署信息已保存到 deployment.json');
}

// 错误处理
main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error('❌ 部署失败:', error);
        process.exit(1);
    });