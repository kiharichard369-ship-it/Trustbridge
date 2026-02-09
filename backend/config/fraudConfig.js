module.exports = {
  fraudRules: {
    priceSuspicious: {
      weight: 0.20,
      threshold: 50,
      percentageBelowMarket: 20
    },
    newMerchant: {
      weight: 0.25,
      threshold: 50,
      daysThreshold: 7
    },
    complaintRatio: {
      weight: 0.30,
      threshold: 50,
      complaintPercentage: 10
    },
    failedTransactions: {
      weight: 0.25,
      threshold: 50,
      failurePercentage: 50
    }
  },
  riskLevels: {
    low: { min: 0, max: 29 },
    medium: { min: 30, max: 59 },
    high: { min: 60, max: 79 },
    critical: { min: 80, max: 100 }
  },
  actions: {
    none: 'No action needed',
    warning: 'Send warning notice',
    suspended: 'Suspend merchant account',
    reviewed: 'Marked as reviewed'
  }
};