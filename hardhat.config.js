require("@nomicfoundation/hardhat-toolbox");



/** @type import('hardhat/config').HardhatUserConfig */

module.exports = {

 solidity: {

    version: "0.8.24",

    settings: { optimizer: { enabled: true, runs: 200 } },

  },






  gasReporter: {

    enabled: process.env.REPORT_GAS === "true",

    outputFile: process.env.GAS_REPORT_FILE || "gas/gas-before.txt",

    noColors: true,

  },

};