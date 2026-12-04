// Auto-generated browser bundle for GitHub Pages (Online Catan)
(function(global) {
  const __modules = {};
  const __cache = {};
  function __define(id, fn) { __modules[id] = fn; }
  function __require(id) {
    const norm = id.replace(/^\.\//, '');
    if (__cache[norm]) return __cache[norm].exports;
    if (!__modules[norm]) throw new Error('Module not found: ' + norm);
    const mod = { exports: {} };
    __cache[norm] = mod;
    __modules[norm](__require, mod, mod.exports);
    return mod.exports;
  }

  __define('bot_weights.json', function(require, module) {
    module.exports = {
  "trainedAt": "2026-12-02T18:00:40.311Z",
  "gamesSimulated": 600,
  "valueSamples": 5828,
  "botTradesExecuted": 603,
  "bestWeights": {
    "pipWeight": 0.82,
    "diversityWeight": 1.79,
    "wheatOreWeight": 1.73,
    "woodBrickWeight": 1.58,
    "harborWeight": 2.13,
    "cityBonus": 12.59,
    "settlementBonus": 11.1,
    "devCardBonus": 5.52,
    "roadBonus": 6.1,
    "bankTradeThreshold": 5,
    "keepWheatOreOnDiscard": 1.85
  },
  "valueWeights": {
    "vp": 0.849,
    "vpDiff": 0.274,
    "cities": 0.538,
    "settlements": 0.181,
    "longestRoad": 0.332,
    "largestArmy": 0.367,
    "knights": 0.05,
    "prodTotal": 0.025,
    "prodWheatOre": -0.024,
    "prodWoodBrick": 0.039,
    "handTotal": 0.087,
    "handWheatOre": 0.099,
    "burstRisk": -0.211,
    "unplayedDevs": 0.237,
    "harborCount": 0.153,
    "blockedPips": -0.008,
    "earlyHandTotal": 0.168,
    "earlyProdTotal": 0.011,
    "lateVpUrgency": 0.526,
    "maxOppUnplayedDevs": -0.141,
    "resDiversity": 0.108,
    "roadLength": 0.052
  },
  "mlpWeights": {
    "W1": [
      [
        0.099,
        0.171,
        0.063,
        -0.139,
        -0.007,
        0.06,
        0.044,
        0.022,
        -0.064,
        -0.03,
        0.122,
        0.095,
        -0.081,
        -0.05,
        -0.03,
        -0.06,
        0.132,
        0.039,
        0.039,
        0.043,
        0.083,
        -0.091
      ],
      [
        0.015,
        -0.206,
        -0.105,
        0.03,
        -0.205,
        -0.094,
        -0.14,
        0.084,
        -0.058,
        -0.086,
        -0.022,
        -0.007,
        0.205,
        0.007,
        -0.145,
        0.062,
        -0.005,
        0.055,
        0.146,
        -0.004,
        -0.01,
        0.071
      ],
      [
        0.136,
        0.26,
        -0.115,
        0.072,
        0.048,
        0.262,
        0.038,
        -0.023,
        0.089,
        0.028,
        0.113,
        0.083,
        0.031,
        -0.096,
        0.12,
        0.03,
        0.115,
        -0.022,
        0.126,
        0.049,
        0.128,
        -0.111
      ],
      [
        -0.041,
        -0.279,
        0.044,
        -0.049,
        -0.182,
        -0.017,
        -0.061,
        -0.03,
        0.122,
        -0.05,
        -0.074,
        0.068,
        0.039,
        0.073,
        -0.026,
        0.141,
        0.042,
        -0.024,
        -0.057,
        0.032,
        -0.027,
        0.201
      ],
      [
        0.054,
        -0.237,
        -0.147,
        0.206,
        -0.15,
        -0.239,
        0.152,
        -0.033,
        0.011,
        -0.063,
        -0.093,
        -0.095,
        0.136,
        0.084,
        -0.018,
        0.065,
        -0.204,
        -0.111,
        0.057,
        -0.046,
        0.168,
        0.355
      ],
      [
        -0.125,
        0.004,
        -0.047,
        -0.075,
        0.158,
        0.1,
        0.09,
        0.017,
        0.076,
        -0.023,
        0.122,
        -0.105,
        -0.129,
        -0.163,
        0.002,
        0.072,
        0.091,
        -0.084,
        -0.056,
        0,
        -0.074,
        -0.058
      ],
      [
        -0.018,
        0.198,
        0.004,
        0.048,
        0.028,
        0.12,
        -0.019,
        -0.118,
        -0.134,
        0.042,
        0.104,
        -0.009,
        -0.026,
        0.052,
        0.124,
        -0.071,
        0.17,
        0.009,
        -0.127,
        0.031,
        -0.014,
        -0.077
      ],
      [
        0.073,
        0.038,
        0,
        -0.025,
        0.115,
        0.113,
        -0.118,
        0.088,
        -0.026,
        0.068,
        0.002,
        0.096,
        0.032,
        0.03,
        -0.089,
        0.072,
        -0.045,
        0.088,
        -0.134,
        0.111,
        -0.117,
        -0.133
      ],
      [
        -0.079,
        0.011,
        -0.04,
        0.068,
        -0.093,
        -0.119,
        -0.102,
        0.07,
        -0.054,
        -0.027,
        -0.064,
        -0.108,
        -0.048,
        -0.082,
        0.002,
        -0.117,
        -0.034,
        0.087,
        -0.054,
        -0.001,
        -0.103,
        0.009
      ],
      [
        -0.102,
        0.031,
        0,
        0.026,
        -0.154,
        -0.081,
        -0.005,
        0.107,
        0.114,
        -0.018,
        0.015,
        -0.087,
        0.092,
        0.034,
        0.071,
        -0.083,
        -0.111,
        -0.127,
        -0.009,
        0.063,
        -0.006,
        -0.024
      ],
      [
        0.016,
        -0.003,
        -0.027,
        -0.089,
        0.073,
        -0.115,
        -0.051,
        0.043,
        0.117,
        0.091,
        -0.007,
        0.116,
        0.055,
        0.039,
        -0.111,
        0.085,
        0.065,
        0.014,
        0.091,
        -0.088,
        -0.063,
        -0.034
      ],
      [
        -0.07,
        -0.106,
        -0.125,
        -0.083,
        0.035,
        0.034,
        -0.062,
        -0.004,
        -0.07,
        -0.068,
        -0.011,
        0.001,
        -0.029,
        -0.088,
        0.005,
        0.052,
        -0.029,
        0.066,
        -0.049,
        -0.119,
        -0.055,
        0.089
      ],
      [
        -0.094,
        -0.325,
        -0.028,
        0.032,
        -0.168,
        -0.137,
        0.019,
        -0.025,
        0.192,
        -0.119,
        0.044,
        -0.054,
        0.08,
        0.078,
        0.013,
        0.009,
        -0.025,
        0.102,
        -0.042,
        0.089,
        0.038,
        0.222
      ],
      [
        -0.009,
        0.513,
        0.115,
        -0.245,
        0.423,
        0.336,
        -0.142,
        -0.012,
        0.012,
        0.227,
        0.019,
        0.162,
        -0.325,
        -0.305,
        0.045,
        -0.009,
        0.237,
        0.088,
        0.003,
        -0.122,
        -0.2,
        -0.466
      ],
      [
        0.111,
        0.3,
        -0.016,
        -0.084,
        0.268,
        0.298,
        0.019,
        -0.084,
        0.049,
        0.071,
        -0.032,
        0.16,
        0.009,
        -0.16,
        0.009,
        0.075,
        0.013,
        -0.059,
        0.013,
        0.046,
        0.023,
        -0.162
      ],
      [
        0.057,
        -0.394,
        -0.077,
        0.101,
        -0.327,
        -0.233,
        0,
        0.089,
        -0.088,
        -0.092,
        -0.136,
        -0.109,
        0.252,
        0.162,
        -0.053,
        0.121,
        -0.124,
        -0.021,
        0.152,
        0.034,
        0.167,
        0.277
      ],
      [
        -0.09,
        -0.002,
        0.07,
        -0.079,
        0.018,
        -0.103,
        -0.104,
        -0.067,
        -0.027,
        -0.09,
        -0.061,
        0.004,
        0.05,
        -0.039,
        -0.088,
        0.096,
        0.048,
        -0.073,
        0.017,
        0.035,
        -0.02,
        0.06
      ],
      [
        0.13,
        -0.105,
        -0.044,
        0.161,
        -0.169,
        0.022,
        -0.094,
        -0.019,
        -0.059,
        -0.077,
        -0.003,
        0.019,
        -0.054,
        0.092,
        0.006,
        0.019,
        -0.16,
        -0.065,
        0.119,
        -0.062,
        0.092,
        0.031
      ],
      [
        0.124,
        0.216,
        -0.011,
        -0.048,
        0.112,
        -0.018,
        0.06,
        0.076,
        -0.048,
        -0.024,
        0.012,
        -0.006,
        0.007,
        0.063,
        0.012,
        -0.099,
        -0.052,
        0.025,
        -0.012,
        0.06,
        -0.086,
        -0.115
      ],
      [
        -0.115,
        0.037,
        0.035,
        0.069,
        0.122,
        -0.025,
        0.066,
        -0.113,
        -0.069,
        0,
        -0.028,
        -0.069,
        -0.055,
        -0.099,
        0.138,
        -0.103,
        -0.086,
        0.017,
        0.076,
        -0.065,
        0.071,
        0.072
      ],
      [
        0.119,
        0.361,
        -0.026,
        -0.157,
        0.388,
        0.278,
        0.209,
        0.014,
        -0.027,
        0.096,
        -0.001,
        0.05,
        -0.245,
        -0.275,
        0.173,
        0.003,
        0.166,
        0.074,
        0.09,
        -0.02,
        0.138,
        -0.391
      ],
      [
        0.124,
        0.069,
        -0.043,
        -0.048,
        0.159,
        0.238,
        0.087,
        -0.13,
        -0.151,
        -0.177,
        -0.081,
        -0.007,
        -0.006,
        -0.106,
        -0.037,
        0.029,
        0.101,
        -0.024,
        0.064,
        -0.108,
        0.077,
        -0.12
      ],
      [
        0.08,
        0.341,
        0.05,
        -0.076,
        0.298,
        0.193,
        -0.159,
        0.032,
        -0.164,
        -0.09,
        0.107,
        0.002,
        0.004,
        -0.018,
        0.153,
        -0.083,
        0.2,
        0.088,
        -0.158,
        -0.129,
        0.023,
        -0.322
      ],
      [
        0.122,
        -0.007,
        0.121,
        -0.067,
        -0.009,
        0.006,
        -0.116,
        -0.037,
        0.016,
        0.058,
        0.127,
        0.124,
        0.018,
        -0.036,
        -0.076,
        0.026,
        0.081,
        -0.057,
        -0.097,
        0.004,
        0.012,
        0.038
      ]
    ],
    "b1": [
      0.001,
      0.025,
      -0.028,
      0.038,
      0.059,
      -0.003,
      -0.022,
      -0.011,
      -0.011,
      0.013,
      0.001,
      0,
      0.111,
      -0.136,
      -0.038,
      0.031,
      0.004,
      0.03,
      -0.006,
      -0.006,
      0.003,
      0.002,
      -0.011,
      -0.002
    ],
    "W2": [
      -0.209,
      0.319,
      -0.359,
      0.283,
      0.529,
      -0.198,
      -0.242,
      -0.129,
      0.095,
      0.124,
      0.03,
      0.005,
      0.394,
      -1.008,
      -0.463,
      0.655,
      0.046,
      0.196,
      -0.153,
      -0.073,
      -0.761,
      -0.28,
      -0.534,
      -0.024
    ],
    "b2": 0
  },
  "insights": {
    "wpaHighWinRate": 59.3,
    "wpaLowWinRate": 7.8
  },
  "ckTrainedAt": "2026-12-03T20:29:27.161Z",
  "ckGamesSimulated": 2000,
  "ckValueSamples": 30570,
  "ckWeights": {
    "pipWeight": 0.83,
    "diversityWeight": 1.74,
    "wheatOreWeight": 2.06,
    "woodBrickWeight": 0.74,
    "harborWeight": 1.26,
    "cityBonus": 12.5,
    "settlementBonus": 13.77,
    "devCardBonus": 4.83,
    "roadBonus": 6.78,
    "bankTradeThreshold": 4,
    "keepWheatOreOnDiscard": 1.01,
    "ckSciencePriority": 1.02,
    "ckTradePriority": 3.47,
    "ckPoliticsPriority": 0.52,
    "ckBarbarianAlertPos": 4,
    "ckKnightDefenseTarget": 2,
    "ckWallHandThreshold": 6,
    "ckPromoteTarget": 3
  },
  "ckValueWeights": {
    "vp": 0.771,
    "vpDiff": 0.147,
    "cities": 0.549,
    "settlements": 0.151,
    "longestRoad": 0.329,
    "largestArmy": 0.367,
    "knights": 0.121,
    "prodTotal": -0.017,
    "prodWheatOre": 0.047,
    "prodWoodBrick": 0.071,
    "handTotal": 0.068,
    "handWheatOre": 0.099,
    "burstRisk": -0.214,
    "unplayedDevs": 0.201,
    "harborCount": 0.149,
    "blockedPips": 0.014,
    "earlyHandTotal": 0.166,
    "earlyProdTotal": 0.02,
    "lateVpUrgency": 0.522,
    "maxOppUnplayedDevs": -0.125,
    "resDiversity": 0.114,
    "roadLength": 0.013
  },
  "ckMlpWeights": {
    "W1": [
      [
        -0.004,
        -0.044,
        -0.045,
        -0.029,
        -0.043,
        0.008,
        -0.021,
        -0.009,
        -0.029,
        -0.056,
        0.025,
        -0.046,
        0.038,
        -0.036,
        0.02,
        -0.013,
        0.018,
        0.014,
        -0.066,
        -0.027,
        -0.011,
        0.04
      ],
      [
        0.03,
        0.007,
        0.03,
        -0.021,
        -0.018,
        0.02,
        0.002,
        -0.006,
        -0.004,
        0.031,
        -0.032,
        0.029,
        -0.022,
        0.029,
        0.005,
        -0.018,
        0.013,
        0.015,
        0.064,
        0.029,
        0.02,
        -0.028
      ],
      [
        0.077,
        0.243,
        0.144,
        0.043,
        0.053,
        0.134,
        -0.032,
        -0.049,
        0.028,
        0.122,
        0.099,
        0.008,
        -0.141,
        -0.006,
        0.102,
        -0.04,
        0.129,
        0.055,
        0.131,
        -0.045,
        -0.025,
        -0.114
      ],
      [
        -0.111,
        -0.198,
        -0.344,
        -0.078,
        -0.21,
        0.027,
        0.244,
        0.366,
        -0.131,
        -0.512,
        -0.028,
        -0.047,
        0.197,
        -0.012,
        -0.296,
        -0.011,
        -0.149,
        -0.044,
        -0.312,
        0.041,
        0.043,
        0.214
      ],
      [
        0.098,
        0.229,
        0.113,
        0.038,
        0.038,
        0.124,
        -0.051,
        -0.07,
        0.037,
        0.184,
        0.062,
        0.048,
        -0.121,
        0.024,
        0.049,
        -0.039,
        0.082,
        0.067,
        0.117,
        -0.036,
        -0.024,
        -0.174
      ],
      [
        0.039,
        0.138,
        0.063,
        0.008,
        0.034,
        0.034,
        0.007,
        -0.033,
        0.017,
        0.062,
        0.076,
        0.038,
        -0.039,
        0.007,
        0.068,
        -0.026,
        0.005,
        0.08,
        0.087,
        0.011,
        0.025,
        -0.021
      ],
      [
        0.08,
        0.173,
        0.116,
        0.061,
        0.08,
        0.124,
        -0.045,
        -0.061,
        0.032,
        0.132,
        0.046,
        0.029,
        -0.062,
        0.029,
        0.081,
        -0.043,
        0.105,
        0.061,
        0.111,
        -0.033,
        -0.008,
        -0.099
      ],
      [
        -0.053,
        -0.193,
        -0.119,
        -0.017,
        -0.082,
        -0.081,
        0.071,
        0.073,
        -0.043,
        -0.161,
        -0.054,
        -0.06,
        0.08,
        -0.008,
        -0.061,
        0.023,
        -0.09,
        -0.029,
        -0.155,
        0.006,
        0.024,
        0.127
      ],
      [
        -0.074,
        -0.141,
        -0.11,
        -0.029,
        -0.047,
        -0.095,
        0.059,
        0.002,
        -0.024,
        -0.128,
        -0.021,
        -0.042,
        0.108,
        -0.025,
        -0.059,
        0.025,
        -0.016,
        -0.059,
        -0.12,
        0.047,
        0.02,
        0.121
      ],
      [
        -0.042,
        -0.09,
        -0.037,
        -0.025,
        -0.022,
        -0.012,
        0.01,
        0.007,
        -0.043,
        -0.082,
        -0.055,
        -0.022,
        0.035,
        -0.03,
        -0.015,
        0.042,
        -0.033,
        0.002,
        -0.094,
        0.029,
        -0.025,
        0.07
      ],
      [
        0.074,
        0.093,
        0.055,
        0.022,
        0.001,
        0.081,
        -0.004,
        -0.048,
        0.037,
        0.102,
        0.018,
        0.041,
        -0.072,
        0.004,
        0.019,
        -0.014,
        0.08,
        0.048,
        0.104,
        -0.022,
        0.033,
        -0.061
      ],
      [
        -0.051,
        -0.058,
        -0.086,
        -0.003,
        -0.059,
        -0.014,
        0.003,
        -0.003,
        -0.008,
        -0.079,
        -0.045,
        -0.016,
        0.039,
        -0.053,
        -0.039,
        0.019,
        -0.046,
        0.002,
        -0.059,
        -0.003,
        -0.005,
        0.072
      ],
      [
        -0.101,
        -0.271,
        -0.225,
        -0.076,
        -0.134,
        -0.081,
        0.122,
        0.213,
        -0.031,
        -0.31,
        -0.118,
        -0.085,
        0.229,
        -0.138,
        -0.14,
        0.035,
        -0.168,
        -0.036,
        -0.199,
        0.024,
        0.018,
        0.28
      ],
      [
        -0.217,
        0.112,
        0.28,
        -0.452,
        0.341,
        0.692,
        -0.156,
        -0.224,
        0.296,
        -0.771,
        0.003,
        0.284,
        -0.26,
        0.029,
        0.03,
        -0.118,
        0.106,
        -0.036,
        -0.141,
        -0.032,
        -0.171,
        -0.555
      ],
      [
        -0.266,
        -0.325,
        -0.169,
        -0.055,
        -0.14,
        -0.203,
        0.131,
        0.131,
        -0.03,
        -0.109,
        -0.205,
        -0.018,
        0.139,
        -0.117,
        -0.083,
        0.034,
        -0.163,
        -0.001,
        -0.151,
        0.062,
        -0.058,
        0.118
      ],
      [
        -0.504,
        -0.527,
        -0.084,
        -0.091,
        -0.265,
        -0.341,
        -0.109,
        0.058,
        -0.086,
        0.126,
        -0.216,
        0.093,
        0.198,
        -0.02,
        -0.072,
        -0.06,
        -0.108,
        -0.115,
        -0.236,
        0.193,
        -0.062,
        -0.033
      ],
      [
        -0.241,
        -0.317,
        0.755,
        -0.445,
        0.268,
        0.186,
        -0.198,
        0.332,
        1.038,
        0.272,
        -0.232,
        0.182,
        0.127,
        -0.066,
        0.23,
        0.623,
        -0.031,
        0.071,
        0.452,
        0.008,
        0.112,
        -0.188
      ],
      [
        0.092,
        0.07,
        0.095,
        0.004,
        0.037,
        0.082,
        0.031,
        -0.045,
        0.033,
        0.085,
        0.062,
        -0.006,
        -0.078,
        -0.015,
        -0.006,
        -0.007,
        0.027,
        0.058,
        0.063,
        -0.028,
        0.002,
        -0.036
      ],
      [
        -0.008,
        -0.031,
        -0.036,
        -0.011,
        -0.045,
        -0.06,
        -0.027,
        -0.013,
        -0.021,
        -0.062,
        -0.059,
        -0.017,
        0.066,
        -0.015,
        -0.039,
        0.041,
        -0.062,
        -0.026,
        -0.05,
        -0.024,
        -0.004,
        0.033
      ],
      [
        0.043,
        0.184,
        0.072,
        -0.003,
        0.063,
        0.07,
        -0.044,
        -0.061,
        0.044,
        0.142,
        0.079,
        0.059,
        -0.107,
        -0.011,
        0.065,
        -0.038,
        0.024,
        0.072,
        0.079,
        -0.043,
        0.022,
        -0.067
      ],
      [
        -0.468,
        -0.471,
        -0.103,
        -0.101,
        -0.341,
        -0.331,
        -0.059,
        0.1,
        -0.037,
        0.12,
        -0.18,
        0.021,
        0.109,
        -0.096,
        -0.04,
        -0.063,
        -0.121,
        -0.111,
        -0.302,
        0.173,
        -0.056,
        -0.013
      ],
      [
        -0.063,
        -0.279,
        -0.154,
        0.001,
        -0.088,
        -0.093,
        0.107,
        0.181,
        -0.057,
        -0.273,
        -0.059,
        -0.084,
        0.175,
        -0.099,
        -0.153,
        0.036,
        -0.068,
        -0.061,
        -0.124,
        0.028,
        -0.014,
        0.145
      ],
      [
        0.487,
        0.487,
        0.142,
        0.119,
        0.332,
        0.366,
        0.008,
        -0.13,
        0.053,
        -0.067,
        0.183,
        -0.038,
        -0.164,
        0.106,
        0.101,
        0.029,
        0.189,
        0.063,
        0.247,
        -0.157,
        0.061,
        -0.008
      ],
      [
        0.001,
        0.08,
        0.003,
        0.011,
        -0.024,
        0.034,
        0.029,
        0.02,
        0.032,
        0.077,
        0.014,
        0.028,
        -0.033,
        -0.014,
        0.024,
        -0.02,
        0.008,
        0.018,
        0.016,
        0.013,
        0.016,
        -0.051
      ]
    ],
    "b1": [
      0.007,
      -0.004,
      -0.052,
      0.603,
      -0.108,
      -0.023,
      -0.075,
      0.092,
      0.057,
      0.029,
      -0.044,
      0.02,
      0.236,
      0.054,
      -0.052,
      -0.103,
      -0.993,
      -0.019,
      0.016,
      -0.077,
      -0.12,
      0.16,
      0.134,
      -0.013
    ],
    "W2": [
      0.084,
      -0.051,
      -0.351,
      0.731,
      -0.353,
      -0.179,
      -0.294,
      0.303,
      0.259,
      0.151,
      -0.196,
      0.139,
      0.55,
      -1.013,
      0.491,
      0.679,
      1.498,
      -0.175,
      0.127,
      -0.258,
      0.65,
      0.436,
      -0.676,
      -0.104
    ],
    "b2": 0
  },
  "ckAnalytics": {
    "totalGamesAnalyzed": 2000,
    "avgTurnsToWin": 31.8,
    "setupCityTerrainWinRate": {
      "wood": {
        "winRate": 29.1,
        "samples": 4346
      },
      "brick": {
        "winRate": 23.5,
        "samples": 3596
      },
      "sheep": {
        "winRate": 24.5,
        "samples": 4298
      },
      "wheat": {
        "winRate": 25.3,
        "samples": 4021
      },
      "ore": {
        "winRate": 24.2,
        "samples": 3333
      }
    },
    "lv3TrackWinRate": {
      "science": {
        "winRate": 44.3,
        "samples": 3623
      },
      "trade": {
        "winRate": 33.7,
        "samples": 3587
      },
      "politics": {
        "winRate": 33,
        "samples": 3756
      }
    },
    "metropolisWinRate": {
      "science": {
        "winRate": 64,
        "samples": 1404
      },
      "trade": {
        "winRate": 40.3,
        "samples": 1322
      },
      "politics": {
        "winRate": 41.4,
        "samples": 1315
      },
      "any": {
        "winRate": 44.9,
        "samples": 3475
      },
      "none": {
        "winRate": 9.7,
        "samples": 4525
      }
    },
    "defenderWinRate": {
      "withDefenderVP": 32.6,
      "withoutDefenderVP": 14.1
    },
    "cityWallStats": {
      "withWallWinRate": 33.5,
      "withoutWallWinRate": 6.4,
      "withWallAvgBurst": 21.54,
      "withoutWallAvgBurst": 25.18
    },
    "longestRoadWinRate": {
      "holder": 53,
      "nonHolder": 15.9
    },
    "winnerAvgVPBreakdown": {
      "settlements": 2.15,
      "cities": 5.28,
      "metropolisVP": 1.98,
      "longestRoad": 1.04,
      "defenderVP": 2.1,
      "progressVP": 0.66,
      "totalVP": 13.21
    }
  }
};
  });
  __define('constants', function(require, module, exports) {
// カタン公式ルール定数（https://catan.jp/guide/ 準拠）

const RESOURCES = ['wood', 'brick', 'sheep', 'wheat', 'ore'];

const RESOURCE_META = {
  wood:  { name: '木材', icon: '🌲', color: '#2d6a4f' },
  brick: { name: 'レンガ', icon: '🧱', color: '#bc4749' },
  sheep: { name: '羊毛', icon: '🐑', color: '#74c69d' },
  wheat: { name: '小麦', icon: '🌾', color: '#e9c46a' },
  ore:   { name: '鉄鉱石', icon: '⛰️', color: '#6c757d' },
};

const TERRAIN_DISTRIBUTION = [
  'wood', 'wood', 'wood', 'wood',
  'brick', 'brick', 'brick',
  'sheep', 'sheep', 'sheep', 'sheep',
  'wheat', 'wheat', 'wheat', 'wheat',
  'ore', 'ore', 'ore',
  'desert',
];

const NUMBER_TOKENS = [
  2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12,
];

// 2d6 の出目の組み合わせ数（全36通り）
const DICE_PIPS = {
  2: 1, 3: 2, 4: 3, 5: 4, 6: 5,
  7: 6,
  8: 5, 9: 4, 10: 3, 11: 2, 12: 1,
};

const HARBOR_TYPES = [
  'any', 'any', 'any', 'any',
  'wood', 'brick', 'sheep', 'wheat', 'ore',
];

const BUILD_COSTS = {
  road:       { wood: 1, brick: 1, sheep: 0, wheat: 0, ore: 0 },
  settlement: { wood: 1, brick: 1, sheep: 1, wheat: 1, ore: 0 },
  city:       { wood: 0, brick: 0, sheep: 0, wheat: 2, ore: 3 },
  devCard:    { wood: 0, brick: 0, sheep: 1, wheat: 1, ore: 1 },
};

const PIECE_LIMITS = {
  road: 15,
  settlement: 5,
  city: 4,
};

const DEV_CARD_DECK = [
  ...Array(14).fill('knight'),
  ...Array(5).fill('vp'),
  ...Array(2).fill('road_building'),
  ...Array(2).fill('year_of_plenty'),
  ...Array(2).fill('monopoly'),
];

const DEV_CARD_META = {
  knight:         { name: '騎士', icon: '⚔️', desc: '盗賊を移動させ、隣接する相手から資源を1枚奪う（3枚以上で最大騎士力＋2点）' },
  vp:             { name: '勝利点', icon: '🏆', desc: '秘密の勝利点＋1点（10点到達時に公開）' },
  road_building:  { name: '街道建設', icon: '🛤️', desc: '無料で街道を2本建設できる' },
  year_of_plenty: { name: '収穫', icon: '🎁', desc: '銀行から好きな資源を2枚獲得する' },
  monopoly:       { name: '独占', icon: '👑', desc: '指定した資源1種類を全プレイヤーからすべて奪う' },
};

const PLAYER_COLORS = [
  { id: 'red',    name: '赤', hex: '#dc2626', light: '#fee2e2', stroke: '#ffffff' },
  { id: 'blue',   name: '青', hex: '#1d4ed8', light: '#dbeafe', stroke: '#ffffff' },
  { id: 'orange', name: '黄橙', hex: '#f59e0b', light: '#fef3c7', stroke: '#1e293b' },
  { id: 'white',  name: '白', hex: '#f8fafc', light: '#e2e8f0', stroke: '#0f172a' },
];

const WINNING_VP = 10;
const CK_WINNING_VP = 13;
const BANK_INITIAL_COUNT = 19;

// ========== 騎士カタン（都市と騎士 / Cities & Knights）定数 ==========
const COMMODITIES = ['cloth', 'paper', 'coin'];
const ALL_CARDS_CK = [...RESOURCES, ...COMMODITIES];

const COMMODITY_META = {
  cloth: { name: '布', short: '布', icon: '🧣', color: '#ca8a04', track: 'trade',    fromTerrain: 'sheep' },
  paper: { name: '紙', short: '紙', icon: '📜', color: '#15803d', track: 'science',  fromTerrain: 'wood' },
  coin:  { name: '貨幣', short: '貨', icon: '🪙', color: '#1d4ed8', track: 'politics', fromTerrain: 'ore' },
};

const CK_TRACKS = {
  trade:    { id: 'trade',    name: '商業', icon: '🟡', commodity: 'cloth', color: '#eab308', lv3Desc: '商品の銀行貿易が2:1' },
  science:  { id: 'science',  name: '科学', icon: '🟢', commodity: 'paper', color: '#22c55e', lv3Desc: '生産0のターンに好きな資源+1' },
  politics: { id: 'politics', name: '政治', icon: '🔵', commodity: 'coin',  color: '#3b82f6', lv3Desc: '強騎士(Lv3)への昇格解放' },
};

const CK_COSTS = {
  knight:   { sheep: 1, ore: 1 },
  activate: { wheat: 1 },
  promote:  { sheep: 1, ore: 1 },
  cityWall: { brick: 2 },
};

const CK_EVENT_DIE_FACES = ['barbarian', 'barbarian', 'barbarian', 'trade', 'science', 'politics'];
const CK_BARBARIAN_MAX = 7; // 7歩目でカタン島に襲来

const CK_PROGRESS_META = {
  // 商業（黄）
  merchant_fleet:    { track: 'trade',    name: '商船団',   icon: '⛵', desc: '選んだ資源または交易品1種を、このターン中2:1で銀行と交換できる' },
  resource_monopoly: { track: 'trade',    name: '資源独占', icon: '👑', desc: '選んだ資源1種を、他プレイヤー全員から最大2枚ずつ奪う' },
  trade_monopoly:    { track: 'trade',    name: '交易独占', icon: '💰', desc: '選んだ交易品1種を、他プレイヤー全員から最大1枚ずつ奪う' },
  master_merchant:   { track: 'trade',    name: '豪商',     icon: '⚖️', desc: '自分よりVPが高い相手1人の手札を見て、好きなカードを2枚奪う' },
  // 科学（緑）
  alchemist:         { track: 'science',  name: '錬金術',   icon: '⚗️', desc: 'サイコロを振る前に使用。赤・黄ダイスの出目を自由に決める' },
  crane:             { track: 'science',  name: 'クレーン', icon: '🏗️', desc: '都市開発1回の交易品コストを1枚軽減して開発する（Lv1は無料）' },
  road_network:      { track: 'science',  name: '道路網',   icon: '🛤️', desc: '無料で街道を2本建設する' },
  printer:           { track: 'science',  name: '印刷機',   icon: '🖨️', desc: '即時＋1勝利点（自動加算）', isVP: true },
  inventor:          { track: 'science',  name: '発明家',   icon: '💡', desc: '2・12・6・8以外の数字チップ2つを選んで入れ替える' },
  irrigation:        { track: 'science',  name: '灌漑',     icon: '🌾', desc: '自分の建物が隣接する小麦ヘクス1つにつき小麦を2枚獲得' },
  mining:            { track: 'science',  name: '鉱山',     icon: '⛏️', desc: '自分の建物が隣接する鉄鉱石ヘクス1つにつき鉄鉱石を2枚獲得' },
  // 政治（青）
  bishop:            { track: 'politics', name: '司教',     icon: '⛪', desc: '盗賊を移動し、隣接する他プレイヤー全員から1枚ずつ奪う' },
  constitution:      { track: 'politics', name: '憲法',     icon: '🏛️', desc: '即時＋1勝利点（自動加算）', isVP: true },
  diplomat:          { track: 'politics', name: '外交官',   icon: '🤝', desc: '端の街道を1本除去（自分の街道なら無料で別の場所に置き直し可能）' },
  spy:               { track: 'politics', name: 'スパイ',   icon: '🕵️', desc: '他プレイヤー1人の進歩カードを見て、1枚選んで奪う' },
  deserter:          { track: 'politics', name: '脱走兵',   icon: '🏳️', desc: '他プレイヤー1人の騎士1体を除去し、同じ強さの自分の騎士を無料配置' },
  warlord:           { track: 'politics', name: '軍神',     icon: '⚔️', desc: '盤面上の自分の騎士すべてを無料で活性化する' },
};

const CK_PROGRESS_DECKS = {
  trade:    ['merchant_fleet', 'merchant_fleet', 'resource_monopoly', 'resource_monopoly', 'trade_monopoly', 'trade_monopoly', 'master_merchant', 'master_merchant'],
  science:  ['alchemist', 'alchemist', 'crane', 'crane', 'road_network', 'road_network', 'printer', 'inventor', 'inventor', 'irrigation', 'irrigation', 'mining', 'mining'],
  politics: ['bishop', 'bishop', 'constitution', 'diplomat', 'diplomat', 'spy', 'spy', 'deserter', 'deserter', 'warlord', 'warlord'],
};

module.exports = {
  RESOURCES,
  RESOURCE_META,
  TERRAIN_DISTRIBUTION,
  NUMBER_TOKENS,
  DICE_PIPS,
  HARBOR_TYPES,
  BUILD_COSTS,
  PIECE_LIMITS,
  DEV_CARD_DECK,
  DEV_CARD_META,
  PLAYER_COLORS,
  WINNING_VP,
  CK_WINNING_VP,
  BANK_INITIAL_COUNT,
  COMMODITIES,
  ALL_CARDS_CK,
  COMMODITY_META,
  CK_TRACKS,
  CK_COSTS,
  CK_EVENT_DIE_FACES,
  CK_BARBARIAN_MAX,
  CK_PROGRESS_META,
  CK_PROGRESS_DECKS,
};

  });
  __define('board', function(require, module, exports) {
// 19ヘクス・54頂点・72辺・9港のカタン盤面ジェネレーター
const { TERRAIN_DISTRIBUTION, NUMBER_TOKENS, HARBOR_TYPES } = require('./constants');

const HEX_SIZE = 58;
const SQRT3 = Math.sqrt(3);

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function axialToPixel(q, r, size = HEX_SIZE) {
  const x = size * SQRT3 * (q + r / 2);
  const y = size * 1.5 * r;
  return { x, y };
}

function hexKey(q, r) {
  return `${q},${r}`;
}

function pointKey(x, y) {
  return `${Math.round(x * 10)},${Math.round(y * 10)}`;
}

const AXIAL_DIRS = [
  [1, 0], [1, -1], [0, -1],
  [-1, 0], [-1, 1], [0, 1],
];

function generateBoard(options = {}) {
  const centerDesert = !!options?.centerDesert;
  // 1. 19枚のヘクス座標（半径2の六角形）
  const coords = [];
  for (let r = -2; r <= 2; r++) {
    const q1 = Math.max(-2, -r - 2);
    const q2 = Math.min(2, -r + 2);
    for (let q = q1; q <= q2; q++) {
      coords.push({ q, r });
    }
  }

  // 2. 地形配置（centerDesert === true のときは中央 (q=0, r=0) に砂漠を固定）
  let terrains;
  if (centerDesert) {
    const others = [];
    let removedDesert = false;
    for (const t of TERRAIN_DISTRIBUTION) {
      if (t === 'desert' && !removedDesert) {
        removedDesert = true;
      } else {
        others.push(t);
      }
    }
    const shuffledOthers = shuffle(others);
    let oi = 0;
    terrains = coords.map((c) => (c.q === 0 && c.r === 0 ? 'desert' : shuffledOthers[oi++]));
  } else {
    terrains = shuffle(TERRAIN_DISTRIBUTION);
  }
  const hexes = coords.map((c, idx) => {
    const { x, y } = axialToPixel(c.q, c.r);
    return {
      id: idx,
      q: c.q,
      r: c.r,
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
      terrain: terrains[idx],
      number: null,
      vertexIds: [],
      edgeIds: [],
    };
  });

  const coordToHex = new Map(hexes.map((h) => [hexKey(h.q, h.r), h]));

  // 3. 数字チップ配置（6と8が隣接しないように配置）
  const nonDesertHexes = hexes.filter((h) => h.terrain !== 'desert');
  let validNumbers = false;
  for (let attempt = 0; attempt < 500; attempt++) {
    const nums = shuffle(NUMBER_TOKENS);
    nonDesertHexes.forEach((h, i) => {
      h.number = nums[i];
    });
    let conflict = false;
    for (const h of nonDesertHexes) {
      if (h.number === 6 || h.number === 8) {
        for (const [dq, dr] of AXIAL_DIRS) {
          const nb = coordToHex.get(hexKey(h.q + dq, h.r + dr));
          if (nb && (nb.number === 6 || nb.number === 8)) {
            conflict = true;
            break;
          }
        }
      }
      if (conflict) break;
    }
    if (!conflict) {
      validNumbers = true;
      break;
    }
  }
  if (!validNumbers) {
    // フォールバック（確率的にほぼ到達しない）
    nonDesertHexes.forEach((h, i) => {
      h.number = NUMBER_TOKENS[i];
    });
  }

  // 4. 頂点(54)と辺(72)の生成
  const vertexMap = new Map();
  const vertices = [];
  const edgeMap = new Map();
  const edges = [];

  for (const hex of hexes) {
    const corners = [];
    for (let i = 0; i < 6; i++) {
      // pointy-top: angles 30, 90, 150, 210, 270, 330 deg
      const angle = (Math.PI / 180) * (60 * i - 30);
      const vx = hex.x + HEX_SIZE * Math.cos(angle);
      const vy = hex.y + HEX_SIZE * Math.sin(angle);
      const key = pointKey(vx, vy);
      let v = vertexMap.get(key);
      if (!v) {
        v = {
          id: vertices.length,
          x: Math.round(vx * 100) / 100,
          y: Math.round(vy * 100) / 100,
          hexIds: [],
          edgeIds: [],
          adjVertices: [],
          harbor: null,
          owner: null,
          building: null, // 'settlement' | 'city'
        };
        vertexMap.set(key, v);
        vertices.push(v);
      }
      if (!v.hexIds.includes(hex.id)) v.hexIds.push(hex.id);
      corners.push(v);
    }
    hex.vertexIds = corners.map((v) => v.id);

    for (let i = 0; i < 6; i++) {
      const v1 = corners[i];
      const v2 = corners[(i + 1) % 6];
      const a = Math.min(v1.id, v2.id);
      const b = Math.max(v1.id, v2.id);
      const eKey = `${a}-${b}`;
      let e = edgeMap.get(eKey);
      if (!e) {
        e = {
          id: edges.length,
          v1: a,
          v2: b,
          x1: vertices[a].x,
          y1: vertices[a].y,
          x2: vertices[b].x,
          y2: vertices[b].y,
          hexIds: [],
          owner: null,
        };
        edgeMap.set(eKey, e);
        edges.push(e);

        vertices[a].edgeIds.push(e.id);
        vertices[b].edgeIds.push(e.id);
        if (!vertices[a].adjVertices.includes(b)) vertices[a].adjVertices.push(b);
        if (!vertices[b].adjVertices.includes(a)) vertices[b].adjVertices.push(a);
      }
      if (!e.hexIds.includes(hex.id)) e.hexIds.push(hex.id);
      if (!hex.edgeIds.includes(e.id)) hex.edgeIds.push(e.id);
    }
  }

  // 5. 9つの港（沿岸の辺30本を時計回りに並べ、均等間隔で9本に配置）
  const coastalEdges = edges
    .filter((e) => e.hexIds.length === 1)
    .map((e) => {
      const mx = (e.x1 + e.x2) / 2;
      const my = (e.y1 + e.y2) / 2;
      return { edge: e, angle: Math.atan2(my, mx), mx, my };
    })
    .sort((a, b) => a.angle - b.angle);

  // 30本の沿岸辺から間隔を空けて9本を選択（頂点が被らないように）
  const harborIndices = [0, 3, 7, 10, 13, 17, 20, 23, 27];
  const harborTypes = shuffle(HARBOR_TYPES);
  const harbors = [];

  harborIndices.forEach((cIdx, hIdx) => {
    const item = coastalEdges[cIdx % coastalEdges.length];
    const e = item.edge;
    const type = harborTypes[hIdx];
    const ratio = type === 'any' ? 3 : 2;
    // 外側（海側）にオフセットした港アイコン位置（接続線が丸に隠れない距離）
    const dist = Math.hypot(item.mx, item.my) || 1;
    const ox = item.mx + (item.mx / dist) * 48;
    const oy = item.my + (item.my / dist) * 48;

    const harbor = {
      id: hIdx,
      type, // 'any' | 'wood' | 'brick' | 'sheep' | 'wheat' | 'ore'
      ratio,
      edgeId: e.id,
      v1: e.v1,
      v2: e.v2,
      x: Math.round(ox * 100) / 100,
      y: Math.round(oy * 100) / 100,
    };
    harbors.push(harbor);
    vertices[e.v1].harbor = { type, ratio };
    vertices[e.v2].harbor = { type, ratio };
  });

  const desertHex = hexes.find((h) => h.terrain === 'desert');

  return {
    hexSize: HEX_SIZE,
    hexes,
    vertices,
    edges,
    harbors,
    robberHexId: desertHex ? desertHex.id : 0,
  };
}

module.exports = { generateBoard, HEX_SIZE };

  });
  __define('value_model', function(require, module, exports) {
// 盤面状態から各プレイヤーの勝利期待値 V(s, p) = P(pが勝つ | s) を計算するモデル
// scripts/train_bot.js で数百試合の盤面データからロジスティック/ソフトマックス学習した重みを使用
const { RESOURCES, DICE_PIPS } = require('./constants');

const FEATURE_NAMES = [
  'vp',                 // 自分の現在VP (0〜10)
  'vpDiff',             // 自分VP − 他プレイヤー最大VP
  'cities',             // 都市数
  'settlements',        // 開拓地数
  'longestRoad',        // 最長交易路保持 (0/1)
  'largestArmy',        // 最大騎士力保持 (0/1)
  'knights',            // 使用済み騎士数
  'prodTotal',          // 非ブロック総ピップ生産力
  'prodWheatOre',       // 小麦＋鉄鉱石のピップ生産力
  'prodWoodBrick',      // 木材＋レンガのピップ生産力
  'handTotal',          // 手札合計枚数
  'handWheatOre',       // 手札の小麦＋鉄鉱石枚数
  'burstRisk',          // 8枚以上の超過枚数（7バースト危険度）
  'unplayedDevs',       // 未使用発展カード枚数
  'harborCount',        // 所有港数
  'blockedPips',        // 盗賊に塞がれている自分のピップ数
  // 局面進行・相手の脅威・多様性に関する拡張特徴量
  'earlyHandTotal',     // 序盤(T1〜T8)の手札枚数（序盤1枚のテンポ価値・序盤強奪の痛さ）
  'earlyProdTotal',     // 序盤(T1〜T8)の生産ピップ（序盤の立ち上がり速度）
  'lateVpUrgency',      // 終盤リーチ圧力（7〜9VP圏の勝利近接度）
  'maxOppUnplayedDevs', // 他プレイヤーの未使用発展カード最大枚数（秘密VP・騎士・独占の脅威）
  'resDiversity',       // 所持資源の種類数 (0〜5)
  'roadLength',         // 自分の最長街道長（最長交易路ポテンシャル）
];

// 学習前の初期重み（学習後は bot_weights.json の valueWeights で上書きされる）
const DEFAULT_VALUE_WEIGHTS = {
  vp: 0.95,
  vpDiff: 0.45,
  cities: 0.55,
  settlements: 0.15,
  longestRoad: 0.35,
  largestArmy: 0.40,
  knights: 0.12,
  prodTotal: 0.08,
  prodWheatOre: 0.09,
  prodWoodBrick: 0.04,
  handTotal: 0.08,
  handWheatOre: 0.12,
  burstRisk: -0.22,
  unplayedDevs: 0.22,
  harborCount: 0.15,
  blockedPips: -0.09,
  earlyHandTotal: 0.18,
  earlyProdTotal: 0.05,
  lateVpUrgency: 0.55,
  maxOppUnplayedDevs: -0.14,
  resDiversity: 0.10,
  roadLength: 0.05,
};

function extractPlayerFeatures(game, player, observerId = null) {
  // observerId が指定されている場合は不完全情報モード：他プレイヤーの秘密VP・発展カード中身は見ない
  const canSeeSecret = (pid) => !observerId || pid === observerId || game.phase === 'finished';

  const isCk = game.mode === 'ck';
  const winTarget = game.winningVP || (isCk ? 13 : 10);
  const vb = game.getVPBreakdown(player.id, canSeeSecret(player.id));
  let maxOtherVP = 0;
  let maxOppUnplayedDevs = 0;
  for (const op of game.players) {
    if (op.id !== player.id) {
      const ovp = game.calcVP(op.id, canSeeSecret(op.id));
      if (ovp > maxOtherVP) maxOtherVP = ovp;
      const opDevs = isCk
        ? (op.progressCards ? op.progressCards.length : 0)
        : op.devCards.filter((c) => !c.played).length;
      if (opDevs > maxOppUnplayedDevs) maxOppUnplayedDevs = opDevs;
    }
  }
  const maxAllVP = Math.max(vb.total, maxOtherVP);

  let prodTotal = 0;
  let prodWheatOre = 0;
  let prodWoodBrick = 0;
  let blockedPips = 0;
  const harborSet = new Set();

  for (const v of game.board.vertices) {
    if (v.owner !== player.id) continue;
    const mult = v.building === 'city' ? 2 : 1;
    if (v.harbor) harborSet.add(`${v.harbor.type}:${v.harbor.ratio}`);
    for (const hid of v.hexIds) {
      const h = game.board.hexes[hid];
      if (h.terrain === 'desert' || !h.number) continue;
      const p = (DICE_PIPS[h.number] || 0) * mult;
      if (hid === game.board.robberHexId) {
        blockedPips += p;
      } else {
        prodTotal += p;
        if (h.terrain === 'wheat' || h.terrain === 'ore') prodWheatOre += p;
        if (h.terrain === 'wood' || h.terrain === 'brick') prodWoodBrick += p;
      }
    }
  }

  const resTotal = RESOURCES.reduce((s, r) => s + (player.resources[r] || 0), 0);
  const commTotal = isCk && player.commodities
    ? Object.values(player.commodities).reduce((s, v) => s + (v || 0), 0)
    : 0;
  const handTotal = resTotal + commTotal;
  const handWheatOre = (player.resources.wheat || 0) + (player.resources.ore || 0) + commTotal;
  const resDiversity = RESOURCES.filter((r) => (player.resources[r] || 0) > 0).length;
  const handLimit = isCk ? 7 + (player.cityWalls || 0) * 2 : 7;
  const burstRisk = handTotal > handLimit ? (handTotal - handLimit) : 0;
  // 相手の発展カード中身を見ない場合、未使用の総枚数だけを使う
  const unplayedDevs = isCk
    ? (player.progressCards ? player.progressCards.length : 0)
    : (canSeeSecret(player.id)
        ? player.devCards.filter((c) => !c.played && c.type !== 'vp').length
        : player.devCards.filter((c) => !c.played).length);

  const trackSum = isCk && player.cityTracks
    ? (player.cityTracks.trade || 0) + (player.cityTracks.science || 0) + (player.cityTracks.politics || 0)
    : 0;
  const activeKnightStr = isCk && typeof game._getActiveKnightStrength === 'function'
    ? game._getActiveKnightStrength(player.id)
    : 0;
  const knightsMetric = isCk ? (activeKnightStr + trackSum * 0.5) : player.knightsPlayed;

  // 序盤係数（T1=1.0 -> T9以降=0.0）＆終盤リーチ係数
  const turn = Math.max(1, game.turnNumber || 1);
  const earlyFactor = Math.max(0, 1 - (turn - 1) / 8);
  const lateFactor = Math.min(1, Math.max(0, (maxAllVP - (winTarget - 5)) / 4));
  const earlyHandTotal = Math.round(handTotal * earlyFactor * 100) / 100;
  const earlyProdTotal = Math.round(prodTotal * earlyFactor * 100) / 100;
  const lateVpUrgency = Math.round(Math.max(0, vb.total - (winTarget - 4)) * lateFactor * 100) / 100;

  return {
    vp: vb.total,
    vpDiff: vb.total - maxOtherVP,
    cities: vb.cities,
    settlements: vb.settlements,
    longestRoad: vb.longestRoad > 0 ? 1 : 0,
    largestArmy: isCk ? ((vb.metropolisVP || 0) / 2) : (vb.largestArmy > 0 ? 1 : 0),
    knights: knightsMetric,
    prodTotal,
    prodWheatOre,
    prodWoodBrick,
    handTotal,
    handWheatOre,
    burstRisk,
    unplayedDevs,
    harborCount: harborSet.size,
    blockedPips,
    earlyHandTotal,
    earlyProdTotal,
    lateVpUrgency,
    maxOppUnplayedDevs,
    resDiversity,
    roadLength: player.longestRoadLength || 0,
  };
}

function dot(features, weights) {
  let s = 0;
  for (const k of FEATURE_NAMES) {
    s += (features[k] || 0) * (weights[k] || 0);
  }
  return s;
}

// 特徴量スケーリング係数（MLP入力を概ね [-2, +2] に収める）
const FEATURE_SCALES = {
  vp: 10, vpDiff: 5, cities: 4, settlements: 5,
  longestRoad: 1, largestArmy: 1, knights: 4,
  prodTotal: 25, prodWheatOre: 12, prodWoodBrick: 12,
  handTotal: 10, handWheatOre: 5, burstRisk: 5,
  unplayedDevs: 4, harborCount: 3, blockedPips: 10,
  earlyHandTotal: 6, earlyProdTotal: 15, lateVpUrgency: 3,
  maxOppUnplayedDevs: 4, resDiversity: 5, roadLength: 8,
};

function featuresToVec(features) {
  return FEATURE_NAMES.map((k) => (features[k] || 0) / (FEATURE_SCALES[k] || 1));
}

// 2層残差ニューラルネットワーク（22 -> H(tanh) -> 1）の順伝播
function mlpForward(vec, mlp) {
  if (!mlp || !mlp.W1 || !mlp.W2) return 0;
  const H = mlp.W1.length;
  let out = mlp.b2 || 0;
  for (let h = 0; h < H; h++) {
    const row = mlp.W1[h];
    let z = mlp.b1[h] || 0;
    for (let j = 0; j < vec.length; j++) {
      z += row[j] * vec[j];
    }
    out += mlp.W2[h] * Math.tanh(z);
  }
  return out;
}

let GLOBAL_MLP = null;
let GLOBAL_CK_WEIGHTS = null;
let GLOBAL_CK_MLP = null;

function setGlobalMlp(mlp) {
  GLOBAL_MLP = mlp || null;
}

function setGlobalCkModel(weights, mlp) {
  GLOBAL_CK_WEIGHTS = weights || null;
  GLOBAL_CK_MLP = mlp || null;
}

// 初期配置フェーズ中、未配置の開拓地・都市を平均期待値で補完する
// （先に置いた人だけ勝率が跳ね上がる先行配置バイアスを完全に解消）
function applySetupCompensation(game, rawFeaturesByPid) {
  const isCk = game.mode === 'ck';
  const compFeatures = {};
  const virtualVps = {};

  for (const p of game.players) {
    const f = { ...rawFeaturesByPid[p.id] };
    const placedCount = (f.settlements || 0) + (f.cities || 0);
    const missing = Math.max(0, 2 - placedCount);
    if (missing > 0) {
      if (isCk) {
        // 騎士カタン：1つ目=開拓地(1VP, ~10.5pip)、2つ目=都市(2VP, ~21pip)
        if (placedCount === 0) {
          f.settlements += 1;
          f.cities += 1;
          f.vp += 3;
          f.prodTotal += 31.5;
          f.prodWheatOre += 12.6;
          f.prodWoodBrick += 12.6;
          f.handTotal += 3;
        } else {
          // 1つ目の開拓地は配置済み、2つ目の都市が未配置
          f.cities += 1;
          f.vp += 2;
          f.prodTotal += 21.0;
          f.prodWheatOre += 8.4;
          f.prodWoodBrick += 8.4;
          f.handTotal += 3;
        }
      } else {
        // 通常カタン：未配置1開拓地あたり平均 1VP, ~11.5pip + 初期街道1本
        f.settlements += missing;
        f.vp += missing;
        f.prodTotal += missing * 11.5;
        f.prodWheatOre += missing * 4.6;
        f.prodWoodBrick += missing * 4.6;
        f.roadLength = Math.max(f.roadLength || 0, 1);
        if (placedCount < 2) f.handTotal += 3;
      }
      f.earlyProdTotal = f.prodTotal;
      f.earlyHandTotal = f.handTotal;
    }
    compFeatures[p.id] = f;
    virtualVps[p.id] = f.vp;
  }

  // 補完後の仮想VPで vpDiff を再計算
  for (const p of game.players) {
    let maxOther = 0;
    for (const op of game.players) {
      if (op.id !== p.id && virtualVps[op.id] > maxOther) maxOther = virtualVps[op.id];
    }
    compFeatures[p.id].vpDiff = virtualVps[p.id] - maxOther;
  }
  return compFeatures;
}

// 潜在建設力（ダイスで都市・開拓地・メトロポリス資源が揃った瞬間に勝率へ前倒し反映）
// ＋ 手番順（先手有利）補正 ＋ 盗賊ブロック影響 ＋ 発展/進歩カードの中身別評価
function computeDynamicLogitBonus(game, p, f, observerId = null) {
  const isCk = game.mode === 'ck';
  const n = game.players.length || 4;
  const turn = Math.max(1, game.turnNumber || 1);
  const canSeeSecret = !observerId || p.id === observerId || game.phase === 'finished';
  let bonus = 0;

  // 1. 手番順（先手有利）補正：序盤〜中盤で先手ほどやや有利（ターン経過で減衰）
  const seatIdx = typeof p.seatIndex === 'number' ? p.seatIndex : game.players.findIndex((x) => x.id === p.id);
  const centerSeat = (n - 1) / 2;
  const orderDecay = Math.max(0.2, 1 - (turn - 1) / 18);
  bonus += (centerSeat - seatIdx) * 0.095 * orderDecay;

  // 初期配置中は手番順補正のみ
  if (game.phase === 'setup_settlement' || game.phase === 'setup_road') {
    return bonus;
  }

  // 2. 盗賊ブロックの直接インパクト（6/8の都市などを塞がれた瞬間にしっかり勝率が下がる）
  if ((f.blockedPips || 0) > 0) {
    bonus -= f.blockedPips * 0.055;
  }

  // 3. 今すぐ建設できる手札ポテンシャル（ダイスで揃った瞬間に勝率が上がる＆奪われると下がる！）
  const isMyMain = game.currentPlayer && game.currentPlayer()?.id === p.id && game.phase === 'main';
  const handLimit = isCk ? 7 + (p.cityWalls || 0) * 2 : 7;
  const overBurst = f.handTotal > handLimit;
  const actMult = isMyMain ? 1.0 : (overBurst ? 0.45 : 0.68);

  const res = p.resources || {};
  // 都市建設可能（麦2・鉄3 ＋ 開拓地あり ＋ 都市コマ残あり）
  if ((res.wheat || 0) >= 2 && (res.ore || 0) >= 3 && (f.settlements || 0) > 0 && (p.citiesLeft || 0) > 0) {
    bonus += 1.55 * actMult;
  }
  // 開拓地建設可能（木1・煉1・羊1・麦1 ＋ 建設可能頂点あり）
  if ((res.wood || 0) >= 1 && (res.brick || 0) >= 1 && (res.sheep || 0) >= 1 && (res.wheat || 0) >= 1 && (p.settlementsLeft || 0) > 0) {
    const canSettle = typeof game.getValidSettlements === 'function' ? game.getValidSettlements(p.id).length > 0 : true;
    if (canSettle) bonus += 0.95 * actMult;
  }
  // 騎士カタン：都市開発（特にLv3能力・Lv4メトロポリス）が今すぐ可能な交易品手札
  if (isCk && (f.cities || 0) > 0 && p.commodities && p.cityTracks) {
    const trackComm = [['science', 'paper'], ['trade', 'cloth'], ['politics', 'coin']];
    for (const [tk, cm] of trackComm) {
      const lv = p.cityTracks[tk] || 0;
      if (lv < 5 && (p.commodities[cm] || 0) >= lv + 1) {
        if (lv + 1 >= 4) bonus += 0.85 * actMult;      // メトロポリス圏
        else if (lv + 1 === 3) bonus += 0.45 * actMult; // Lv3特殊能力
        else bonus += 0.22 * actMult;
      }
    }
  }

  // 4. 発展カード・進歩カードの「内容別」評価（中身が見えている本人＆試合終了後のみ詳細評価、他家の伏せカードは平均値）
  if (!isCk && Array.isArray(p.devCards)) {
    const unplayed = p.devCards.filter((c) => !c.played);
    if (canSeeSecret) {
      const armyBest = game.largestArmyBest || 2;
      const roadBest = game.longestRoadBest || 4;
      for (const c of unplayed) {
        if (c.type === 'monopoly') {
          // 他全員が持つ最多資源の総枚数に応じて評価（独占の爆発力！）
          let maxSteal = 0;
          for (const r of RESOURCES) {
            let sumOpp = 0;
            for (const op of game.players) {
              if (op.id !== p.id) sumOpp += (op.resources?.[r] || 0);
            }
            if (sumOpp > maxSteal) maxSteal = sumOpp;
          }
          bonus += Math.min(1.05, 0.30 + maxSteal * 0.11);
        } else if (c.type === 'road_building') {
          const canGrabLR = (p.longestRoadLength || 0) + 2 > roadBest && game.longestRoadHolder !== p.id;
          bonus += canGrabLR ? 0.80 : 0.45;
        } else if (c.type === 'year_of_plenty') {
          bonus += 0.42;
        } else if (c.type === 'knight') {
          const nearArmy = (p.knightsPlayed || 0) + 1 > armyBest && game.largestArmyHolder !== p.id;
          bonus += nearArmy ? 0.55 : 0.20;
        }
        // vp はすでに f.vp に +1 として計上済み
      }
    } else {
      // 相手の伏せカードは秘密を漏らさないよう平均期待値で評価
      bonus += unplayed.length * 0.28;
    }
  } else if (isCk && Array.isArray(p.progressCards)) {
    if (canSeeSecret) {
      const PROG_VAL = {
        alchemist: 0.58, resource_monopoly: 0.62, master_merchant: 0.60,
        road_network: 0.52, crane: 0.50, bishop: 0.42, deserter: 0.45,
        diplomat: 0.38, merchant_fleet: 0.38, irrigation: 0.36, mining: 0.36,
        warlord: 0.35, inventor: 0.28, spy: 0.28, trade_monopoly: 0.28,
      };
      for (const c of p.progressCards) {
        bonus += PROG_VAL[c.type] || 0.25;
      }
    } else {
      bonus += p.progressCards.length * 0.35;
    }
  }

  return bonus;
}

// 全プレイヤーの勝利確率分布 { [playerId]: 0.0 〜 1.0 } を Softmax で算出（合計 = 1.0）
// Linear + 2層MLP の残差ニューラルネットワークで特徴量間の非線形相互作用まで評価する
function predictWinProbs(game, weights = DEFAULT_VALUE_WEIGHTS, observerId = null, mlpOverride = undefined) {
  if (game.phase === 'finished' && game.winnerId) {
    const out = {};
    for (const p of game.players) out[p.id] = p.id === game.winnerId ? 1.0 : 0.0;
    return out;
  }

  // 先手決めサイコロ中は全員完全均等（4人なら25%ずつ）
  if (game.phase === 'order_roll') {
    const eq = 1 / (game.players.length || 4);
    const out = {};
    for (const p of game.players) out[p.id] = eq;
    return out;
  }

  const isCk = game.mode === 'ck';
  const winTarget = game.winningVP || (isCk ? 13 : 10);
  const useWeights = (isCk && GLOBAL_CK_WEIGHTS && weights === DEFAULT_VALUE_WEIGHTS) ? GLOBAL_CK_WEIGHTS : (isCk && GLOBAL_CK_WEIGHTS && mlpOverride === undefined ? GLOBAL_CK_WEIGHTS : weights);
  const mlp = mlpOverride !== undefined ? mlpOverride : (isCk && GLOBAL_CK_MLP ? GLOBAL_CK_MLP : GLOBAL_MLP);

  const rawMap = {};
  for (const p of game.players) {
    rawMap[p.id] = extractPlayerFeatures(game, p, observerId);
  }
  const isSetup = game.phase === 'setup_settlement' || game.phase === 'setup_road';
  const featMap = isSetup ? applySetupCompensation(game, rawMap) : rawMap;

  const logits = game.players.map((p) => {
    const f = featMap[p.id];
    if (!isSetup && f.vp >= winTarget) return { id: p.id, z: 30 };
    const zLin = dot(f, useWeights);
    const zNn = mlp ? mlpForward(featuresToVec(f), mlp) : 0;
    const zDyn = computeDynamicLogitBonus(game, p, f, observerId);
    return { id: p.id, z: zLin + zNn + zDyn };
  });

  const maxZ = Math.max(...logits.map((x) => x.z));
  const exps = logits.map((x) => ({ id: x.id, e: Math.exp(Math.max(-30, Math.min(30, x.z - maxZ))) }));
  const sumE = exps.reduce((s, x) => s + x.e, 0) || 1;

  const probs = {};
  for (const x of exps) probs[x.id] = x.e / sumE;
  return probs;
}

module.exports = {
  FEATURE_NAMES,
  FEATURE_SCALES,
  DEFAULT_VALUE_WEIGHTS,
  extractPlayerFeatures,
  featuresToVec,
  mlpForward,
  setGlobalMlp,
  setGlobalCkModel,
  predictWinProbs,
};

  });
  __define('advisor', function(require, module, exports) {
// 盤面スナップショット＆AI最善手（数値ベース＋学習重み寄与度）解析モジュール
const { RESOURCES, RESOURCE_META, BUILD_COSTS, DICE_PIPS } = require('./constants');
const { FEATURE_NAMES, DEFAULT_VALUE_WEIGHTS, extractPlayerFeatures, predictWinProbs } = require('./value_model');

const FEATURE_LABELS = {
  vp: '勝利点(VP)',
  vpDiff: 'トップとのVP差',
  cities: '都市数',
  settlements: '開拓地数',
  longestRoad: '最長交易路',
  largestArmy: '最大騎士力',
  knights: '騎士使用数',
  prodTotal: '総資源生産力(ピップ)',
  prodWheatOre: '小麦・鉄生産力',
  prodWoodBrick: '木・煉瓦生産力',
  handTotal: '手札枚数',
  handWheatOre: '手札の小麦・鉄',
  burstRisk: '7バースト危険度',
  unplayedDevs: '未使用発展カード',
  harborCount: '所有港数',
  blockedPips: '盗賊ブロック損失',
  earlyHandTotal: '序盤の手札テンポ価値',
  earlyProdTotal: '序盤の生産力価値',
  lateVpUrgency: '終盤リーチ圧力',
  maxOppUnplayedDevs: '相手の発展カード脅威',
  resDiversity: '所持資源の多様性',
  roadLength: '最長街道長',
};

function totalCards(res) {
  return RESOURCES.reduce((s, r) => s + (res[r] || 0), 0);
}

function hasRes(res, cost) {
  return RESOURCES.every((r) => (res[r] || 0) >= (cost[r] || 0));
}

function vertexSummary(board, vid) {
  const v = board.vertices[vid];
  if (!v) return `頂点#${vid}`;
  const parts = v.hexIds.map((hid) => {
    const h = board.hexes[hid];
    if (h.terrain === 'desert') return '🏜️砂';
    return `${RESOURCE_META[h.terrain].icon}${h.number}`;
  });
  const port = v.harbor ? `(${v.harbor.type === 'any' ? '3:1港' : RESOURCE_META[v.harbor.type].icon + '2:1港'})` : '';
  return `[${parts.join('/')}]${port}`;
}

function captureSnapshot(game) {
  return {
    robberHexId: game.board.robberHexId,
    vertices: game.board.vertices
      .filter((v) => v.owner)
      .map((v) => ({ id: v.id, owner: v.owner, building: v.building })),
    edges: game.board.edges
      .filter((e) => e.owner)
      .map((e) => ({ id: e.id, owner: e.owner })),
    players: game.players.map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      vp: game.calcVP(p.id, true),
      hand: { ...p.resources },
      handTotal: totalCards(p.resources),
      devCount: p.devCards.filter((c) => !c.played).length,
    })),
  };
}

function computeWeightBreakdown(beforeFeat, afterFeat, weights) {
  const items = [];
  for (const k of FEATURE_NAMES) {
    const diff = Math.round(((afterFeat[k] || 0) - (beforeFeat[k] || 0)) * 100) / 100;
    if (diff === 0) continue;
    const w = Math.round((weights[k] || 0) * 1000) / 1000;
    const impact = Math.round(diff * w * 1000) / 1000;
    if (Math.abs(impact) < 0.005) continue;
    items.push({
      key: k,
      label: FEATURE_LABELS[k] || k,
      weight: w,
      diff,
      impact,
    });
  }
  items.sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact));
  return items.slice(0, 5);
}

// 1手仮想適用して V_theta(s, p) と学習重み寄与度を算出（必ず原状復帰）
function evalHypothetical(game, player, weights, beforeFeat, applyFn, revertFn) {
  applyFn();
  const afterProbs = predictWinProbs(game, weights, player.id);
  const afterFeat = extractPlayerFeatures(game, player, player.id);
  revertFn();
  return {
    winProbPct: Math.round((afterProbs[player.id] || 0) * 1000) / 10,
    breakdown: computeWeightBreakdown(beforeFeat, afterFeat, weights),
  };
}

function evaluateMainCandidates(game, playerId, weights = DEFAULT_VALUE_WEIGHTS) {
  const p = game.getPlayer(playerId);
  if (!p) return null;

  const beforeProbs = predictWinProbs(game, weights, playerId);
  const baseWinProbPct = Math.round((beforeProbs[playerId] || 0) * 1000) / 10;
  const beforeFeat = extractPlayerFeatures(game, p, playerId);
  const candidates = [];

  // 1. そのままターン終了（温存）
  candidates.push({
    key: 'end_turn',
    actionType: 'end_turn',
    label: '⏭️ 温存してターン終了',
    highlight: null,
    winProbPct: baseWinProbPct,
    deltaPct: 0,
    breakdown: [],
  });

  // 2. 都市建設
  if (p.citiesLeft > 0 && hasRes(p.resources, BUILD_COSTS.city)) {
    const validCities = game.getValidCities(playerId);
    for (const vid of validCities) {
      const v = game.board.vertices[vid];
      const res = evalHypothetical(
        game, p, weights, beforeFeat,
        () => {
          v.building = 'city';
          p.resources.wheat -= 2;
          p.resources.ore -= 3;
        },
        () => {
          v.building = 'settlement';
          p.resources.wheat += 2;
          p.resources.ore += 3;
        }
      );
      candidates.push({
        key: `build_city:${vid}`,
        actionType: 'build_city',
        label: `🏰 都市化 ${vertexSummary(game.board, vid)}`,
        highlight: { vertexId: vid },
        winProbPct: res.winProbPct,
        deltaPct: Math.round((res.winProbPct - baseWinProbPct) * 10) / 10,
        breakdown: res.breakdown,
      });
    }
  }

  // 3. 開拓地建設
  if (p.settlementsLeft > 0 && hasRes(p.resources, BUILD_COSTS.settlement)) {
    const validSetts = game.getValidSettlements(playerId);
    for (const vid of validSetts) {
      const v = game.board.vertices[vid];
      const res = evalHypothetical(
        game, p, weights, beforeFeat,
        () => {
          v.owner = playerId;
          v.building = 'settlement';
          p.resources.wood -= 1; p.resources.brick -= 1; p.resources.sheep -= 1; p.resources.wheat -= 1;
        },
        () => {
          v.owner = null;
          v.building = null;
          p.resources.wood += 1; p.resources.brick += 1; p.resources.sheep += 1; p.resources.wheat += 1;
        }
      );
      candidates.push({
        key: `build_settlement:${vid}`,
        actionType: 'build_settlement',
        label: `🏠 開拓地 ${vertexSummary(game.board, vid)}`,
        highlight: { vertexId: vid },
        winProbPct: res.winProbPct,
        deltaPct: Math.round((res.winProbPct - baseWinProbPct) * 10) / 10,
        breakdown: res.breakdown,
      });
    }
  }

  // 4. 発展カード購入
  if (game.devDeck.length > 0 && hasRes(p.resources, BUILD_COSTS.devCard)) {
    const dummyCard = { id: -999, type: 'knight', boughtTurn: game.turnNumber, played: false };
    const res = evalHypothetical(
      game, p, weights, beforeFeat,
      () => {
        p.resources.sheep -= 1; p.resources.wheat -= 1; p.resources.ore -= 1;
        p.devCards.push(dummyCard);
      },
      () => {
        p.devCards.pop();
        p.resources.sheep += 1; p.resources.wheat += 1; p.resources.ore += 1;
      }
    );
    candidates.push({
      key: 'buy_dev_card',
      actionType: 'buy_dev_card',
      label: '🃏 発展カード購入',
      highlight: null,
      winProbPct: res.winProbPct,
      deltaPct: Math.round((res.winProbPct - baseWinProbPct) * 10) / 10,
      breakdown: res.breakdown,
    });
  }

  // 5. 街道建設（代表的な合法辺を評価）
  if (p.roadsLeft > 0 && hasRes(p.resources, BUILD_COSTS.road)) {
    const validRoads = game.getValidRoads(playerId).slice(0, 6);
    let bestRoadCand = null;
    for (const eid of validRoads) {
      const e = game.board.edges[eid];
      const prevHolder = game.longestRoadHolder;
      const prevBest = game.longestRoadBest;
      const prevLen = p.longestRoadLength;
      const res = evalHypothetical(
        game, p, weights, beforeFeat,
        () => {
          e.owner = playerId;
          p.resources.wood -= 1; p.resources.brick -= 1;
          game.updateLongestRoad(true);
        },
        () => {
          e.owner = null;
          p.resources.wood += 1; p.resources.brick += 1;
          game.longestRoadHolder = prevHolder;
          game.longestRoadBest = prevBest;
          p.longestRoadLength = prevLen;
        }
      );
      const cand = {
        key: `build_road:${eid}`,
        actionType: 'build_road',
        label: `🛤️ 街道建設 (辺#${eid})`,
        highlight: { edgeId: eid },
        winProbPct: res.winProbPct,
        deltaPct: Math.round((res.winProbPct - baseWinProbPct) * 10) / 10,
        breakdown: res.breakdown,
      };
      // 2手詰めチェック：この街道を伸ばした直後に開拓地を建てて10VP勝利確定できるか？
      if (p.settlementsLeft > 0 && game.calcVP(playerId, true) >= 9) {
        e.owner = playerId;
        p.resources.wood -= 1; p.resources.brick -= 1;
        const canWinNext = hasRes(p.resources, BUILD_COSTS.settlement) && game.getValidSettlements(playerId).length > 0;
        e.owner = null;
        p.resources.wood += 1; p.resources.brick += 1;
        if (canWinNext) {
          cand.winProbPct = 100;
          cand.deltaPct = Math.round((100 - baseWinProbPct) * 10) / 10;
          cand.label = `🏆 街道→開拓で勝利確定! (辺#${eid})`;
        }
      }
      if (!bestRoadCand || cand.winProbPct > bestRoadCand.winProbPct) {
        bestRoadCand = cand;
      }
    }
    if (bestRoadCand) candidates.push(bestRoadCand);
  }

  // 6. 銀行/港貿易（最良の1件のみ追加）
  const ratios = game.getTradeRatios(playerId);
  let bestTradeCand = null;
  for (const give of RESOURCES) {
    const ratio = ratios[give];
    if ((p.resources[give] || 0) < ratio) continue;
    for (const want of RESOURCES) {
      if (want === give || (game.bank[want] || 0) <= 0) continue;
      const res = evalHypothetical(
        game, p, weights, beforeFeat,
        () => {
          p.resources[give] -= ratio;
          p.resources[want] += 1;
        },
        () => {
          p.resources[give] += ratio;
          p.resources[want] -= 1;
        }
      );
      const cand = {
        key: `bank_trade:${give}:${want}`,
        actionType: 'bank_trade',
        label: `⚓ 貿易(${ratio}:1) ${RESOURCE_META[give].icon}→${RESOURCE_META[want].icon}`,
        highlight: null,
        winProbPct: res.winProbPct,
        deltaPct: Math.round((res.winProbPct - baseWinProbPct) * 10) / 10,
        breakdown: res.breakdown,
      };
      // 2手詰めチェック：この貿易の直後に都市化または開拓地で10VP勝利確定できるか？
      if (game.calcVP(playerId, true) >= 9) {
        p.resources[give] -= ratio; p.resources[want] += 1;
        const winCity = p.citiesLeft > 0 && hasRes(p.resources, BUILD_COSTS.city) && game.getValidCities(playerId).length > 0;
        const winSett = p.settlementsLeft > 0 && hasRes(p.resources, BUILD_COSTS.settlement) && game.getValidSettlements(playerId).length > 0;
        p.resources[give] += ratio; p.resources[want] -= 1;
        if (winCity || winSett) {
          cand.winProbPct = 100;
          cand.deltaPct = Math.round((100 - baseWinProbPct) * 10) / 10;
          cand.label = `🏆 貿易(${RESOURCE_META[give].icon}→${RESOURCE_META[want].icon})→${winCity ? '都市' : '開拓'}で勝利確定!`;
        }
      }
      if (!bestTradeCand || cand.winProbPct > bestTradeCand.winProbPct) {
        bestTradeCand = cand;
      }
    }
  }
  if (bestTradeCand) candidates.push(bestTradeCand);

  // 7. 使用可能な発展カード（メインフェーズでの使用）
  const devCands = evaluatePlayableDevCards(game, p, weights, beforeFeat, baseWinProbPct, false);
  for (const dc of devCands) candidates.push(dc);

  candidates.sort((a, b) => b.winProbPct - a.winProbPct);
  return {
    baseWinProbPct,
    candidates,
  };
}

// 発展カード（騎士・独占・収穫・街道建設）の使用価値を仮想評価
function evaluatePlayableDevCards(game, p, weights, beforeFeat, baseWinProbPct, isPreRoll = false) {
  if (game.devCardPlayedThisTurn) return [];
  const playable = p.devCards.filter((c) => !c.played && c.type !== 'vp' && c.boughtTurn < game.turnNumber);
  if (playable.length === 0) return [];

  const seenTypes = new Set();
  const out = [];
  for (const card of playable) {
    if (seenTypes.has(card.type)) continue;
    seenTypes.add(card.type);

    if (card.type === 'knight') {
      // 最善の盗賊移動先（自分のブロック解除＋相手トップ妨害）＋騎士+1（最大騎士力含む）を仮想評価
      const robberEval = evaluateRobberCandidates(game, p.id);
      const bestHexId = robberEval.candidates[0]?.highlight?.hexId ?? game.board.robberHexId;
      const prevRobber = game.board.robberHexId;
      const prevKnights = p.knightsPlayed;
      const prevArmyHolder = game.largestArmyHolder;
      const prevArmyBest = game.largestArmyBest;

      // サイコロ前に自分のマスが塞がれている場合は、今ロールで資源を取り逃さない実益ボーナスを加算
      let ownBlockedPips = 0;
      const curHex = game.board.hexes[prevRobber];
      if (isPreRoll && curHex && curHex.number) {
        for (const vid of curHex.vertexIds) {
          const v = game.board.vertices[vid];
          if (v.owner === p.id) ownBlockedPips += (DICE_PIPS[curHex.number] || 0) * (v.building === 'city' ? 2 : 1);
        }
      }

      const res = evalHypothetical(
        game, p, weights, beforeFeat,
        () => {
          card.played = true;
          p.knightsPlayed += 1;
          game.board.robberHexId = bestHexId;
          game.updateLargestArmy(true);
        },
        () => {
          card.played = false;
          p.knightsPlayed = prevKnights;
          game.board.robberHexId = prevRobber;
          game.largestArmyHolder = prevArmyHolder;
          game.largestArmyBest = prevArmyBest;
        }
      );
      const preRollBonus = isPreRoll ? Math.round(ownBlockedPips * 0.45 * 10) / 10 : 0;
      const wp = Math.min(99.5, Math.round((res.winProbPct + preRollBonus) * 10) / 10);
      out.push({
        key: 'play_dev:knight',
        actionType: 'play_dev_card',
        label: isPreRoll ? '⚔️ 振る前に騎士を使う' : '⚔️ 騎士を使う',
        highlight: { hexId: bestHexId },
        winProbPct: wp,
        deltaPct: Math.round((wp - baseWinProbPct) * 10) / 10,
        breakdown: res.breakdown,
      });
    } else if (card.type === 'monopoly') {
      let bestMono = null;
      for (const r of RESOURCES) {
        const snapshots = game.players.map((pl) => ({ pl, cnt: pl.resources[r] }));
        const totalOthers = snapshots.filter((x) => x.pl.id !== p.id).reduce((s, x) => s + x.cnt, 0);
        if (totalOthers === 0) continue;
        const res = evalHypothetical(
          game, p, weights, beforeFeat,
          () => {
            card.played = true;
            for (const x of snapshots) {
              if (x.pl.id !== p.id) { x.pl.resources[r] = 0; p.resources[r] += x.cnt; }
            }
          },
          () => {
            card.played = false;
            for (const x of snapshots) x.pl.resources[r] = x.cnt;
          }
        );
        const cand = {
          key: `play_dev:monopoly:${r}`,
          actionType: 'play_dev_card',
          label: `👑 独占(${RESOURCE_META[r].icon}×${totalOthers})`,
          highlight: null,
          winProbPct: res.winProbPct,
          deltaPct: Math.round((res.winProbPct - baseWinProbPct) * 10) / 10,
          breakdown: res.breakdown,
        };
        if (!bestMono || cand.winProbPct > bestMono.winProbPct) bestMono = cand;
      }
      if (bestMono) out.push(bestMono);
    } else if (card.type === 'year_of_plenty') {
      let bestYop = null;
      for (let i = 0; i < RESOURCES.length; i++) {
        for (let j = i; j < RESOURCES.length; j++) {
          const r1 = RESOURCES[i], r2 = RESOURCES[j];
          const res = evalHypothetical(
            game, p, weights, beforeFeat,
            () => { card.played = true; p.resources[r1] += 1; p.resources[r2] += 1; },
            () => { card.played = false; p.resources[r1] -= 1; p.resources[r2] -= 1; }
          );
          const cand = {
            key: `play_dev:yop:${r1}:${r2}`,
            actionType: 'play_dev_card',
            label: `🎁 収穫(${RESOURCE_META[r1].icon}${RESOURCE_META[r2].icon})`,
            highlight: null,
            winProbPct: res.winProbPct,
            deltaPct: Math.round((res.winProbPct - baseWinProbPct) * 10) / 10,
            breakdown: res.breakdown,
          };
          if (!bestYop || cand.winProbPct > bestYop.winProbPct) bestYop = cand;
        }
      }
      if (bestYop) out.push(bestYop);
    } else if (card.type === 'road_building') {
      const validRoads = game.getValidRoads(p.id);
      if (validRoads.length > 0 && p.roadsLeft > 0) {
        const eid = validRoads[0];
        const e = game.board.edges[eid];
        const prevHolder = game.longestRoadHolder;
        const prevBest = game.longestRoadBest;
        const prevLen = p.longestRoadLength;
        const res = evalHypothetical(
          game, p, weights, beforeFeat,
          () => { card.played = true; e.owner = p.id; game.updateLongestRoad(true); },
          () => { card.played = false; e.owner = null; game.longestRoadHolder = prevHolder; game.longestRoadBest = prevBest; p.longestRoadLength = prevLen; }
        );
        out.push({
          key: 'play_dev:road_building',
          actionType: 'play_dev_card',
          label: '🛤️ 街道建設を使う',
          highlight: { edgeId: eid },
          winProbPct: res.winProbPct,
          deltaPct: Math.round((res.winProbPct - baseWinProbPct) * 10) / 10,
          breakdown: res.breakdown,
        });
      }
    }
  }
  return out;
}

// サイコロ前：そのまま振る vs 発展カード（騎士等）を先に使う
function evaluatePreRollCandidates(game, playerId, weights = DEFAULT_VALUE_WEIGHTS) {
  const p = game.getPlayer(playerId);
  if (!p) return null;
  const beforeProbs = predictWinProbs(game, weights, playerId);
  const baseWinProbPct = Math.round((beforeProbs[playerId] || 0) * 1000) / 10;
  const beforeFeat = extractPlayerFeatures(game, p, playerId);
  const devCands = evaluatePlayableDevCards(game, p, weights, beforeFeat, baseWinProbPct, true);
  if (devCands.length === 0) return null; // 使える発展カードがない時はサイコロを振る一択

  const candidates = [
    {
      key: 'roll_dice',
      actionType: 'roll_dice',
      label: '🎲 そのままサイコロを振る',
      highlight: null,
      winProbPct: baseWinProbPct,
      deltaPct: 0,
      breakdown: [],
    },
    ...devCands,
  ];
  candidates.sort((a, b) => b.winProbPct - a.winProbPct);
  return { baseWinProbPct, candidates };
}

// 盗賊強奪：誰から奪うのが一番勝率が上がるか（相手の手札の各資源を1枚奪った期待値で厳密評価）
function evaluateStealCandidates(game, playerId, weights = DEFAULT_VALUE_WEIGHTS) {
  const p = game.getPlayer(playerId);
  const targets = game.stealTargets || [];
  if (!p || targets.length === 0) return null;

  const beforeProbs = predictWinProbs(game, weights, playerId);
  const baseWinProbPct = Math.round((beforeProbs[playerId] || 0) * 1000) / 10;
  const candidates = [];

  for (const tid of targets) {
    const op = game.getPlayer(tid);
    if (!op) continue;
    const total = totalCards(op.resources);
    if (total <= 0) continue;

    let expProb = 0;
    for (const r of RESOURCES) {
      const cnt = op.resources[r] || 0;
      if (cnt <= 0) continue;
      op.resources[r] -= 1;
      p.resources[r] += 1;
      const after = predictWinProbs(game, weights, playerId);
      op.resources[r] += 1;
      p.resources[r] -= 1;
      expProb += (cnt / total) * (after[playerId] || 0);
    }
    const wp = Math.round(expProb * 1000) / 10;
    candidates.push({
      key: `steal:${tid}`,
      actionType: 'steal_from',
      targetId: tid,
      label: `👤 ${op.name} から奪う`,
      highlight: null,
      winProbPct: wp,
      deltaPct: Math.round((wp - baseWinProbPct) * 10) / 10,
      breakdown: [],
    });
  }
  candidates.sort((a, b) => b.winProbPct - a.winProbPct);
  return { baseWinProbPct, candidates };
}

// 7バースト破棄：どの資源を捨てるのが最も勝率低下が少ないか
function evaluateDiscardAdvice(game, playerId, need, weights = DEFAULT_VALUE_WEIGHTS) {
  const p = game.getPlayer(playerId);
  if (!p || !need || need <= 0) return null;
  const plan = { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 };
  const backup = { ...p.resources };

  try {
    for (let step = 0; step < need; step++) {
      let bestRes = null;
      let bestProb = -1;
      for (const r of RESOURCES) {
        if (p.resources[r] <= 0) continue;
        p.resources[r] -= 1;
        const prob = predictWinProbs(game, weights, playerId)[playerId] || 0;
        p.resources[r] += 1;
        if (prob > bestProb) {
          bestProb = prob;
          bestRes = r;
        }
      }
      if (!bestRes) break;
      p.resources[bestRes] -= 1;
      plan[bestRes] += 1;
    }
  } finally {
    for (const r of RESOURCES) p.resources[r] = backup[r];
  }
  return plan;
}

function evaluateSetupCandidates(game, playerId) {
  const valid = game.getValidSetupSettlements();
  const ownedRes = new Set();
  for (const v of game.board.vertices) {
    if (v.owner !== playerId) continue;
    for (const hid of v.hexIds) {
      const h = game.board.hexes[hid];
      if (h.terrain !== 'desert') ownedRes.add(h.terrain);
    }
  }

  const scored = valid.map((vid) => {
    const v = game.board.vertices[vid];
    let pips = 0;
    let wheatOre = 0;
    let newTypes = 0;
    const localSet = new Set();
    for (const hid of v.hexIds) {
      const h = game.board.hexes[hid];
      if (h.terrain === 'desert' || !h.number) continue;
      const dp = DICE_PIPS[h.number] || 0;
      pips += dp;
      if (h.terrain === 'wheat' || h.terrain === 'ore') wheatOre += dp;
      if (!localSet.has(h.terrain)) {
        localSet.add(h.terrain);
        if (!ownedRes.has(h.terrain)) newTypes += 1;
      }
    }
    const portBonus = v.harbor ? (v.harbor.type === 'any' ? 1.8 : 2.2) : 0;
    const score = Math.round((pips * 1.15 + wheatOre * 0.45 + newTypes * 2.1 + portBonus) * 10) / 10;
    const breakdown = [
      { key: 'prodTotal', label: '総生産ピップ', weight: 1.15, diff: pips, impact: Math.round(pips * 1.15 * 10) / 10 },
      { key: 'prodWheatOre', label: '小麦・鉄ピップ', weight: 0.45, diff: wheatOre, impact: Math.round(wheatOre * 0.45 * 10) / 10 },
      { key: 'diversity', label: '新規資源種数', weight: 2.1, diff: newTypes, impact: Math.round(newTypes * 2.1 * 10) / 10 },
    ];
    if (portBonus > 0) {
      breakdown.push({ key: 'harborCount', label: '港ボーナス', weight: portBonus, diff: 1, impact: portBonus });
    }
    return {
      key: `setup_settlement:${vid}`,
      actionType: 'setup_settlement',
      label: `🏠 初期開拓地 ${vertexSummary(game.board, vid)}`,
      highlight: { vertexId: vid },
      winProbPct: score, // 初期配置は評価スコア表示
      isSetupScore: true,
      deltaPct: 0,
      breakdown,
    };
  });

  scored.sort((a, b) => b.winProbPct - a.winProbPct);
  return { baseWinProbPct: 25, candidates: scored };
}

// 初期街道・無料街道の方向候補を評価（先の空き開拓地ポテンシャル・港・拡張性）
function evaluateRoadCandidates(game, playerId, edgeIds) {
  const b = game.board;
  const ownedRes = new Set();
  for (const v of b.vertices) {
    if (v.owner !== playerId) continue;
    for (const hid of v.hexIds) {
      const h = b.hexes[hid];
      if (h.terrain !== 'desert') ownedRes.add(h.terrain);
    }
  }

  const scoreVertexPotential = (vid) => {
    const v = b.vertices[vid];
    if (!v || !game.isDistanceRuleOk(vid)) return 0;
    let pips = 0;
    let newTypes = 0;
    const seen = new Set();
    for (const hid of v.hexIds) {
      const h = b.hexes[hid];
      if (h.terrain === 'desert' || !h.number) continue;
      pips += DICE_PIPS[h.number] || 0;
      if (!seen.has(h.terrain)) {
        seen.add(h.terrain);
        if (!ownedRes.has(h.terrain)) newTypes += 1;
      }
    }
    const port = v.harbor ? (v.harbor.type === 'any' ? 2.0 : 2.6) : 0;
    return pips + newTypes * 2.0 + port;
  };

  const scored = edgeIds.map((eid) => {
    const e = b.edges[eid];
    // どちらの頂点が伸び先かを判定
    const v1Owned = b.vertices[e.v1].owner === playerId;
    const tipV = v1Owned ? b.vertices[e.v2] : b.vertices[e.v1];

    // 伸び先から1歩先（距離ルールを満たす将来の開拓地候補）の最良ポテンシャルを探索
    let bestTargetScore = 0;
    let bestTargetVid = tipV.id;
    let openBranches = 0;
    for (const adjVid of tipV.adjVertices) {
      if (adjVid === (v1Owned ? e.v1 : e.v2)) continue;
      const sc = scoreVertexPotential(adjVid);
      if (sc > bestTargetScore) {
        bestTargetScore = sc;
        bestTargetVid = adjVid;
      }
      if (b.vertices[adjVid].owner === null) openBranches += 1;
    }
    // 中心寄りの拡張性（外周行き止まりより内側へ伸ばす方を優遇）
    const distFromCenter = Math.hypot(tipV.x, tipV.y);
    const centerBonus = Math.max(0, (220 - distFromCenter) / 80);
    const total = Math.round((bestTargetScore * 1.0 + openBranches * 1.2 + centerBonus) * 10) / 10;

    return {
      key: `setup_road:${eid}`,
      actionType: 'setup_road',
      label: `🛤️ ${vertexSummary(b, bestTargetVid)}方向`,
      highlight: { edgeId: eid },
      winProbPct: total,
      deltaPct: 0,
      isSetupScore: true,
      breakdown: [],
    };
  });

  scored.sort((a, b) => b.winProbPct - a.winProbPct);
  return { baseWinProbPct: 25, candidates: scored };
}

// 盗賊移動先候補の評価（トップの相手の高生産マスを止めつつ自分のマスを避ける）
function evaluateRobberCandidates(game, playerId) {
  const b = game.board;
  const scored = [];
  for (const hex of b.hexes) {
    if (hex.id === b.robberHexId) continue;
    const pips = hex.terrain === 'desert' || !hex.number ? 0 : (DICE_PIPS[hex.number] || 0);
    let score = 0;
    let selfHit = 0;
    const victimNames = new Set();
    for (const vid of hex.vertexIds) {
      const v = b.vertices[vid];
      if (!v.owner) continue;
      const mult = v.building === 'city' ? 2 : 1;
      if (v.owner === playerId) {
        selfHit += pips * mult;
      } else {
        const op = game.getPlayer(v.owner);
        const opVp = game.calcVP(v.owner, false);
        const vpMult = 1 + Math.max(0, opVp - 2) * 0.25;
        const stealBonus = totalCards(op.resources) > 0 ? 3.0 : 0;
        score += pips * mult * vpMult + stealBonus;
        victimNames.add(op.name);
      }
    }
    score -= selfHit * 2.2;
    const hLabel = hex.terrain === 'desert' ? '🏜️砂漠' : `${RESOURCE_META[hex.terrain].icon}${hex.number}`;
    const vText = victimNames.size > 0 ? `(${[...victimNames].slice(0, 2).join('・')})` : '';
    scored.push({
      key: `move_robber:${hex.id}`,
      actionType: 'move_robber',
      label: `🏴‍☠️ ${hLabel}${vText}`,
      highlight: { hexId: hex.id },
      winProbPct: Math.round(score * 10) / 10,
      deltaPct: 0,
      isSetupScore: true,
      breakdown: [],
    });
  }
  scored.sort((a, b) => b.winProbPct - a.winProbPct);
  return { baseWinProbPct: 25, candidates: scored };
}

// 麻雀AI（Mortal / NAGA）風のリアルタイム推奨行動％（温度付きSoftmax分布）を算出
function computeLiveAssist(game, playerId, weights = DEFAULT_VALUE_WEIGHTS) {
  if (!game) return null;
  // 7バースト破棄は自分の手番でなくても発生する
  if (game.phase === 'discard' && game.pendingDiscards && game.pendingDiscards[playerId] > 0) {
    const need = game.pendingDiscards[playerId];
    const plan = evaluateDiscardAdvice(game, playerId, need, weights);
    return {
      phase: 'discard',
      isSetup: false,
      discardPlan: plan,
      items: [],
    };
  }

  if (game.currentPlayer().id !== playerId) return null;
  let evalRes = null;
  let temp = 2.5;
  let isSetup = false;

  if (game.phase === 'pre_roll') {
    evalRes = evaluatePreRollCandidates(game, playerId, weights);
    temp = 1.6;
  } else if (game.phase === 'robber_steal') {
    evalRes = evaluateStealCandidates(game, playerId, weights);
    temp = 1.2;
  } else if (game.phase === 'setup_settlement') {
    evalRes = evaluateSetupCandidates(game, playerId);
    temp = 2.2;
    isSetup = true;
  } else if (game.phase === 'setup_road') {
    const valid = game.getValidSetupRoads(game.lastSetupSettlementId);
    evalRes = evaluateRoadCandidates(game, playerId, valid);
    temp = 2.0;
    isSetup = true;
  } else if (game.phase === 'road_building') {
    const valid = game.getValidRoads(playerId);
    evalRes = evaluateRoadCandidates(game, playerId, valid);
    temp = 2.0;
    isSetup = true;
  } else if (game.phase === 'robber_move') {
    evalRes = evaluateRobberCandidates(game, playerId);
    temp = 4.0;
    isSetup = true;
  } else if (game.phase === 'main') {
    evalRes = evaluateMainCandidates(game, playerId, weights);
    temp = 2.4;
  } else {
    return null;
  }

  if (!evalRes || !evalRes.candidates || evalRes.candidates.length === 0) return null;
  const top = evalRes.candidates.slice(0, 4);
  const maxVal = Math.max(...top.map((c) => c.winProbPct));
  const exps = top.map((c) => Math.exp(Math.max(-20, Math.min(20, (c.winProbPct - maxVal) / temp))));
  const sumE = exps.reduce((a, b) => a + b, 0) || 1;

  const items = top.slice(0, 3).map((c, i) => ({
    rank: i + 1,
    actionType: c.actionType,
    targetId: c.targetId || null,
    label: c.label,
    highlight: c.highlight,
    recommendPct: Math.max(1, Math.round((exps[i] / sumE) * 100)),
    winProbPct: c.winProbPct,
    deltaPct: c.deltaPct,
    isSetup,
  }));

  // 表示合計がちょうど100%になるよう1位で微調整
  const sumPct = items.reduce((s, x) => s + x.recommendPct, 0);
  if (items.length > 0 && sumPct !== 100) {
    items[0].recommendPct = Math.max(1, items[0].recommendPct + (100 - sumPct));
  }

  return {
    phase: game.phase,
    isSetup,
    baseWinProbPct: evalRes.baseWinProbPct,
    items,
  };
}

module.exports = {
  FEATURE_LABELS,
  captureSnapshot,
  evaluateMainCandidates,
  evaluateSetupCandidates,
  computeLiveAssist,
  vertexSummary,
};

  });
  __define('engine', function(require, module, exports) {
// カタン完全ルールエンジン ＋ 運カウンター（Luck Counter）
const {
  RESOURCES,
  RESOURCE_META,
  DICE_PIPS,
  BUILD_COSTS,
  PIECE_LIMITS,
  DEV_CARD_DECK,
  DEV_CARD_META,
  PLAYER_COLORS,
  WINNING_VP,
  CK_WINNING_VP,
  BANK_INITIAL_COUNT,
  COMMODITIES,
  COMMODITY_META,
  CK_TRACKS,
  CK_COSTS,
  CK_EVENT_DIE_FACES,
  CK_BARBARIAN_MAX,
  CK_PROGRESS_META,
  CK_PROGRESS_DECKS,
} = require('./constants');
const { generateBoard } = require('./board');
const { DEFAULT_VALUE_WEIGHTS, predictWinProbs, setGlobalMlp, setGlobalCkModel } = require('./value_model');
const { captureSnapshot, evaluateMainCandidates, evaluateSetupCandidates, computeLiveAssist, vertexSummary } = require('./advisor');

let VALUE_WEIGHTS = { ...DEFAULT_VALUE_WEIGHTS };
try {
  const saved = require('./bot_weights.json');
  if (saved && saved.valueWeights) {
    VALUE_WEIGHTS = { ...DEFAULT_VALUE_WEIGHTS, ...saved.valueWeights };
  }
  if (saved && saved.mlpWeights) {
    setGlobalMlp(saved.mlpWeights);
  }
  if (saved && (saved.ckValueWeights || saved.ckMlpWeights)) {
    setGlobalCkModel(saved.ckValueWeights || null, saved.ckMlpWeights || null);
  }
} catch {
  // 学習前または未生成時はデフォルト重みを使用
}

function setValueWeights(w) {
  if (w) VALUE_WEIGHTS = { ...DEFAULT_VALUE_WEIGHTS, ...w };
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function emptyHand() {
  return { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 };
}

function totalCards(hand) {
  if (!hand) return 0;
  return Object.values(hand).reduce((s, v) => s + (v || 0), 0);
}

function hasResources(hand, cost) {
  return RESOURCES.every((r) => (hand[r] || 0) >= (cost[r] || 0));
}

function createPlayerLuck() {
  return {
    actualGainedByDice: 0,
    expectedGainedByDice: 0,
    luckScore: 0,         // カード枚数差分（参考）
    // 勝利期待値差分（WPA: %ポイント単位。例 +12.4 = 運で勝率が12.4%上がった）
    wpaTotal: 0,
    wpaDice: 0,           // サイコロ出目による勝率増減
    wpaSteal: 0,          // 盗賊の強奪・被奪による勝率増減
    wpaBurst: 0,          // 7バーストによる勝率増減
    wpaDevDraw: 0,        // 発展カードの引きによる勝率増減
    stolenFromCount: 0,   // 盗賊に狙われた回数
    stolenFromCards: 0,   // 盗賊に奪われた枚数
    stoleCards: 0,        // 盗賊で奪った枚数
    burstLostCards: 0,    // 7のバーストで捨てた枚数
    robberBlockedLoss: 0, // 盗賊に塞がれて取り損ねた枚数
    monopolyLostCards: 0, // 独占で奪われた枚数
    monopolyGainedCards: 0,
  };
}

class CatanGame {
  constructor(playerDefs, customBoard = null, options = {}) {
    // playerDefs: [{ id, name, isBot }] (3〜4人)
    this.mode = options.mode === 'ck' ? 'ck' : 'standard';
    this.winningVP = this.mode === 'ck' ? CK_WINNING_VP : WINNING_VP;
    this.board = customBoard ? JSON.parse(JSON.stringify(customBoard)) : generateBoard();
    for (const v of this.board.vertices) {
      if (v.knight === undefined) v.knight = null;
      if (v.cityWall === undefined) v.cityWall = false;
      if (v.metropolis === undefined) v.metropolis = null;
    }
    this.showWinProbInGame = !!options.showWinProbInGame;
    this.showLuckInGame = options.showLuckInGame !== false;
    this.allowAiAssist = !!options.allowAiAssist;
    this.allowActionEval = !!options.allowActionEval;
    this.reviewMoments = [];
    this.reviewSeq = 0;
    this.bank = {};
    RESOURCES.forEach((r) => {
      this.bank[r] = BANK_INITIAL_COUNT;
    });
    COMMODITIES.forEach((c) => {
      this.bank[c] = 12;
    });
    this.devDeck = this.mode === 'ck' ? [] : shuffle(DEV_CARD_DECK);

    this.ck = {
      barbarianPos: 0,
      barbarianMax: CK_BARBARIAN_MAX,
      barbarianFirstAttackDone: false,
      lastEventDie: null,
      merchantFleetCard: null, // 商船団で今ターン2:1交換可能なカード
      bishopActive: false,     // 司教で盗賊移動中（隣接全員から1枚ずつ奪う）
      freeKnightLevel: 0,      // 脱走兵で無料配置する騎士のレベル
      pendingAqueduct: [],     // 科学Lv3（水道橋）で好きな資源を1枚選ぶ待ちプレイヤーID一覧
      metropolis: { trade: null, science: null, politics: null }, // { ownerId, vertexId, level }
      progressDecks: {
        trade: shuffle(CK_PROGRESS_DECKS.trade),
        science: shuffle(CK_PROGRESS_DECKS.science),
        politics: shuffle(CK_PROGRESS_DECKS.politics),
      },
    };

    const shuffledDefs = shuffle(playerDefs);
    this.players = shuffledDefs.map((p, idx) => ({
      id: p.id,
      name: p.name,
      isBot: !!p.isBot,
      seatIndex: idx,
      color: PLAYER_COLORS[idx],
      resources: emptyHand(),
      commodities: { cloth: 0, paper: 0, coin: 0 },
      cityTracks: { trade: 0, science: 0, politics: 0 },
      cityWalls: 0,
      defenderVP: 0,
      progressVP: 0,
      progressCards: [],   // [{ id, type, track, meta }]
      knightsLeft: { 1: 2, 2: 2, 3: 2 },
      devCards: [],        // [{ id, type, boughtTurn, played }]
      knightsPlayed: 0,
      roadsLeft: PIECE_LIMITS.road,
      settlementsLeft: PIECE_LIMITS.settlement,
      citiesLeft: PIECE_LIMITS.city,
      longestRoadLength: 0,
      luck: createPlayerLuck(),
      aiStats: { decisions: 0, bestMatches: 0, totalRegret: 0 },
    }));

    this.devCardSeq = 1;
    this.turnNumber = 1;
    this.currentPlayerIndex = 0;

    // フェーズ管理:
    // 'order_roll' (先手決めサイコロ)
    // 'setup_settlement' -> 'setup_road' (スネーク順)
    // 'pre_roll' -> 'discard' / 'robber_move' / 'robber_steal' -> 'main'
    // 'road_building' (街道建設カードで2本配置中)
    // 'finished'
    this.phase = 'order_roll';
    this.orderRollCandidates = this.players.map((p) => p.id);
    this.orderRolls = {}; // { [playerId]: { d1, d2, sum } }
    this.orderRollRound = 1;

    this.setupOrder = [
      ...this.players.map((_, i) => i),
      ...this.players.map((_, i) => i).reverse(),
    ];
    this.setupStep = 0;
    this.lastSetupSettlementId = null;

    this.devCardPlayedThisTurn = false;
    this.freeRoadsToPlace = 0;
    this.lastDice = null; // { d1, d2, sum, seq, rollerName, kind }
    this.rollSeq = 0;
    this.lastEvent = null; // { seq, kind, icon, title, subtitle, theme }
    this.eventSeq = 0;

    // 7バースト待ち: { [playerId]: discardCount }
    this.pendingDiscards = {};
    // 盗賊強奪候補プレイヤーID配列
    this.stealTargets = [];
    this.prevRobberHexId = null;
    // 盗賊移動後の遷移先 ('main' または 'pre_roll')
    this.postRobberPhase = 'main';

    // 特別カード保持者（playerId または null）
    this.longestRoadHolder = null;
    this.longestRoadBest = 4; // 5本以上で獲得
    this.largestArmyHolder = null;
    this.largestArmyBest = 2; // 3枚以上で獲得

    // プレイヤー間貿易オファー
    this.activeTrade = null; // { id, fromId, fromName, targetId, targetName, give, want, responses }
    this.tradeSeq = 1;

    // 個人完結アクションの取り消しスタック（ランダム・交渉・他者干渉が入ったら即クリア）
    this.undoStack = [];

    // 全体運統計（サイコロ出目分布＋勝率変動のターニングポイント）
    this.diceCounts = {};
    for (let n = 2; n <= 12; n++) this.diceCounts[n] = 0;
    this.totalRolls = 0;
    this.rollHistory = [];
    this.turningPoints = []; // [{ turn, category, playerId, playerName, deltaPct, desc }]
    this.winProbHistory = []; // [{ step, turn, actor, action, probs, deltas }]

    this.winnerId = null;
    this.logs = [];
    this.addLog(`🏝️ カタン開拓スタート！まずはサイコロを振って順番を決めます（${this.currentPlayer().name} の番）。`);
  }

  addLog(text) {
    this.logs.push({
      id: this.logs.length + 1,
      ts: Date.now(),
      text,
    });
    if (this.logs.length > 150) this.logs.shift();
  }

  _emitEvent(kind, icon, title, subtitle, theme = 'gold', extra = null) {
    this.eventSeq += 1;
    this.lastEvent = { seq: this.eventSeq, kind, icon, title, subtitle, theme, ...(extra || {}) };
  }

  _recordProbHistory(actorName, actionLabel, actorId = null) {
    const probsRaw = predictWinProbs(this, VALUE_WEIGHTS, null);
    const probs = {};
    const deltas = {};
    const prev = this.winProbHistory.length > 0 ? this.winProbHistory[this.winProbHistory.length - 1].probs : null;
    for (const p of this.players) {
      const pct = Math.round((probsRaw[p.id] || 0) * 1000) / 10;
      probs[p.id] = pct;
      deltas[p.id] = prev ? Math.round((pct - (prev[p.id] || 0)) * 10) / 10 : 0;
    }
    this.probSeq = (this.probSeq || 0) + 1;
    const entry = {
      seq: this.probSeq,
      step: this.winProbHistory.length + 1,
      turn: this.turnNumber,
      actor: actorName,
      actorId,
      action: actionLabel,
      probs,
      deltas,
    };
    this.winProbHistory.push(entry);
    if (actorId) {
      if (!this.lastPlayerActionEval) this.lastPlayerActionEval = {};
      this.lastPlayerActionEval[actorId] = {
        seq: entry.seq,
        turn: entry.turn,
        action: entry.action,
        delta: deltas[actorId] || 0,
      };
    }
    if (this.winProbHistory.length > 300) {
      // 古い履歴を間引かず先頭と直近を保持
      this.winProbHistory = [this.winProbHistory[0], ...this.winProbHistory.slice(-299)];
    }
  }

  // 全プレイヤーの主要選択をAI評価して精度統計(aiStats)を集計＋人間には盤面スナップショットを記録
  _recordReviewMoment(player, mode, chosenKey, chosenLabel, chosenHighlight = null) {
    if (!player) return;
    try {
      const evalRes = mode === 'setup'
        ? evaluateSetupCandidates(this, player.id)
        : evaluateMainCandidates(this, player.id, VALUE_WEIGHTS);
      if (!evalRes || !evalRes.candidates || evalRes.candidates.length < 2) return;

      const best = evalRes.candidates[0];
      let chosen = evalRes.candidates.find((c) => c.key === chosenKey);
      if (!chosen) {
        chosen = {
          key: chosenKey,
          actionType: chosenKey.split(':')[0],
          label: chosenLabel,
          highlight: chosenHighlight,
          winProbPct: evalRes.baseWinProbPct,
          deltaPct: 0,
          isSetupScore: mode === 'setup',
          breakdown: [],
        };
      }
      const regret = Math.max(0, Math.round((best.winProbPct - chosen.winProbPct) * 10) / 10);

      // 全プレイヤー（人間＋AI）のAI最適行動統計を更新
      if (player.aiStats) {
        player.aiStats.decisions += 1;
        const matchThreshold = mode === 'setup' ? 0.5 : 0.6;
        if (best.key === chosen.key || regret <= matchThreshold) {
          player.aiStats.bestMatches += 1;
        }
        // 初期配置スコア差は勝率%換算にスケール調整(×0.5)
        const normRegret = mode === 'setup' ? regret * 0.5 : regret;
        player.aiStats.totalRegret = Math.round((player.aiStats.totalRegret + normRegret) * 10) / 10;
      }

      if (player.isBot) return; // 盤面スナップショット保存は人間のみ
      const top3 = evalRes.candidates.slice(0, 3);
      this.reviewSeq += 1;
      this.reviewMoments.push({
        id: this.reviewSeq,
        mode,
        turn: this.turnNumber,
        playerId: player.id,
        playerName: player.name,
        baseWinProbPct: evalRes.baseWinProbPct,
        chosen,
        best,
        top3,
        regret,
        snapshot: captureSnapshot(this),
      });
      if (this.reviewMoments.length > 28) {
        // 初期配置と分岐点（regret大）を優先して残す
        const setups = this.reviewMoments.filter((m) => m.mode === 'setup');
        const mains = this.reviewMoments.filter((m) => m.mode !== 'setup');
        mains.sort((a, b) => (b.regret - a.regret) || (b.id - a.id));
        const kept = [...setups, ...mains.slice(0, 24)].sort((a, b) => a.id - b.id);
        this.reviewMoments = kept;
      }
    } catch {
      // 振り返り記録の失敗でゲーム進行を止めない
    }
  }

  // ランダム事象の前後で勝利期待値 V(s) の差分（WPA %ポイント）を運として記録
  _recordWpaDelta(beforeProbs, category, descBuilder) {
    const afterProbs = predictWinProbs(this, VALUE_WEIGHTS);
    const fieldMap = {
      dice: 'wpaDice',
      steal: 'wpaSteal',
      burst: 'wpaBurst',
      dev: 'wpaDevDraw',
    };
    const field = fieldMap[category] || 'wpaDice';
    for (const p of this.players) {
      const deltaPct = Math.round(((afterProbs[p.id] || 0) - (beforeProbs[p.id] || 0)) * 1000) / 10;
      if (deltaPct === 0) continue;
      p.luck[field] = Math.round((p.luck[field] + deltaPct) * 10) / 10;
      p.luck.wpaTotal = Math.round((p.luck.wpaDice + p.luck.wpaSteal + p.luck.wpaBurst + p.luck.wpaDevDraw) * 10) / 10;
      if (Math.abs(deltaPct) >= 2.5 && descBuilder) {
        this.turningPoints.push({
          turn: this.turnNumber,
          category,
          playerId: p.id,
          playerName: p.name,
          deltaPct,
          desc: descBuilder(p, deltaPct),
        });
        if (this.turningPoints.length > 80) {
          this.turningPoints.sort((a, b) => Math.abs(b.deltaPct) - Math.abs(a.deltaPct));
          this.turningPoints = this.turningPoints.slice(0, 60);
        }
      }
    }
  }

  currentPlayer() {
    return this.players[this.currentPlayerIndex];
  }

  getPlayer(playerId) {
    return this.players.find((p) => p.id === playerId) || null;
  }

  assertTurn(playerId) {
    if (this.phase === 'finished') throw new Error('ゲームはすでに終了しています');
    if (this.currentPlayer().id !== playerId) throw new Error('あなたの手番ではありません');
  }

  // ---------------------------------------------------------------------------
  // 取り消し（Undo）：個人完結アクション（初期開拓地・街道/開拓地/都市建設・銀行/港貿易）のみ
  // ---------------------------------------------------------------------------
  _pushUndo(playerId, label) {
    const snapshot = {
      playerId,
      label,
      phase: this.phase,
      setupStep: this.setupStep,
      lastSetupSettlementId: this.lastSetupSettlementId,
      board: JSON.parse(JSON.stringify(this.board)),
      bank: { ...this.bank },
      players: JSON.parse(JSON.stringify(this.players)),
      ck: JSON.parse(JSON.stringify(this.ck)),
      longestRoadHolder: this.longestRoadHolder,
      longestRoadBest: this.longestRoadBest,
    };
    this.undoStack.push(snapshot);
    if (this.undoStack.length > 20) this.undoStack.shift();
  }

  _clearUndo() {
    this.undoStack = [];
  }

  _isUndoablePhase() {
    return (
      this.phase === 'main' ||
      this.phase === 'setup_road' ||
      this.phase === 'setup_settlement' ||
      (this.phase === 'pre_roll' && this.totalRolls === 0)
    );
  }

  undoLastAction(playerId) {
    this.assertTurn(playerId);
    if (!this._isUndoablePhase()) {
      throw new Error('今は取り消しできません');
    }
    if (this.undoStack.length === 0) throw new Error('取り消せる操作がありません（交渉やカード購入後は取り消せません）');

    const top = this.undoStack[this.undoStack.length - 1];
    if (top.playerId !== playerId) throw new Error('取り消せる操作がありません');

    this.undoStack.pop();
    this.phase = top.phase;
    this.setupStep = top.setupStep;
    this.lastSetupSettlementId = top.lastSetupSettlementId;
    this.board = top.board;
    this.bank = top.bank;
    this.players = top.players;
    if (top.ck) this.ck = top.ck;
    this.longestRoadHolder = top.longestRoadHolder;
    this.longestRoadBest = top.longestRoadBest;
    this.addLog(`↩️ ${this.currentPlayer().name} が「${top.label}」を取り消しました。`);
  }

  giveFromBank(player, resource, amount) {
    const actual = Math.min(this.bank[resource], amount);
    if (actual > 0) {
      this.bank[resource] -= actual;
      player.resources[resource] += actual;
    }
    return actual;
  }

  payToBank(player, cost) {
    if (!hasResources(player.resources, cost)) {
      throw new Error('資源が足りません');
    }
    for (const r of RESOURCES) {
      const c = cost[r] || 0;
      if (c > 0) {
        player.resources[r] -= c;
        this.bank[r] += c;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 建設可能位置チェック
  // ---------------------------------------------------------------------------
  isDistanceRuleOk(vertexId) {
    const v = this.board.vertices[vertexId];
    if (!v || v.owner !== null || v.knight !== null) return false;
    return v.adjVertices.every((adjId) => this.board.vertices[adjId].owner === null);
  }

  getValidSetupSettlements() {
    return this.board.vertices
      .filter((v) => this.isDistanceRuleOk(v.id))
      .map((v) => v.id);
  }

  getValidSetupRoads(vertexId) {
    const v = this.board.vertices[vertexId];
    if (!v) return [];
    return v.edgeIds.filter((eid) => this.board.edges[eid].owner === null);
  }

  getValidSettlements(playerId) {
    const p = this.getPlayer(playerId);
    if (!p || p.settlementsLeft <= 0) return [];
    return this.board.vertices
      .filter((v) => {
        if (!this.isDistanceRuleOk(v.id)) return false;
        // 自分の街道に隣接している必要がある
        return v.edgeIds.some((eid) => this.board.edges[eid].owner === playerId);
      })
      .map((v) => v.id);
  }

  getValidCities(playerId) {
    const p = this.getPlayer(playerId);
    if (!p || p.citiesLeft <= 0) return [];
    return this.board.vertices
      .filter((v) => v.owner === playerId && v.building === 'settlement')
      .map((v) => v.id);
  }

  getValidRoads(playerId) {
    const p = this.getPlayer(playerId);
    if (!p || p.roadsLeft <= 0) return [];
    return this.board.edges
      .filter((e) => {
        if (e.owner !== null) return false;
        for (const vid of [e.v1, e.v2]) {
          const v = this.board.vertices[vid];
          if (v.owner === playerId) return true;
          // 相手の建物または相手の騎士がある頂点を通過して街道を伸ばすことはできない
          if (v.owner === null && (!v.knight || v.knight.owner === playerId)) {
            if (v.edgeIds.some((oeid) => this.board.edges[oeid].owner === playerId)) {
              return true;
            }
          }
        }
        return false;
      })
      .map((e) => e.id);
  }

  // ---------------------------------------------------------------------------
  // 先手決めサイコロ（公式ルール：最も大きい出目の人から時計回り）
  // ---------------------------------------------------------------------------
  rollForOrder(playerId) {
    this.assertTurn(playerId);
    if (this.phase !== 'order_roll') throw new Error('今は順番決めフェーズではありません');

    const p = this.currentPlayer();
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    const sum = d1 + d2;
    this.rollSeq += 1;
    this.lastDice = { d1, d2, sum, seq: this.rollSeq, rollerName: p.name, kind: 'order' };
    this.orderRolls[p.id] = { d1, d2, sum };
    this.addLog(`🎲【順番決め】${p.name}：${d1} ＋ ${d2} ＝ 【${sum}】`);

    // 次の未ロール候補を探す
    const nextCandidateId = this.orderRollCandidates.find((cid) => !this.orderRolls[cid]);
    if (nextCandidateId) {
      this.currentPlayerIndex = this.players.findIndex((pl) => pl.id === nextCandidateId);
      return this.lastDice;
    }

    // 候補全員が振り終わった ➔ 最高出目を判定
    let maxSum = -1;
    for (const cid of this.orderRollCandidates) {
      if (this.orderRolls[cid].sum > maxSum) maxSum = this.orderRolls[cid].sum;
    }
    const winners = this.orderRollCandidates.filter((cid) => this.orderRolls[cid].sum === maxSum);

    if (winners.length > 1) {
      // 同点決戦（再ロール）
      const names = winners.map((id) => this.getPlayer(id).name).join('・');
      this.orderRollRound += 1;
      this.orderRollCandidates = winners;
      this.orderRolls = {};
      this.currentPlayerIndex = this.players.findIndex((pl) => pl.id === winners[0]);
      this.addLog(`⚡ 最高出目【${maxSum}】で同点！${names} で決戦ロールを行います！`);
      return this.lastDice;
    }

    // 先手決定！その人を先頭に席順を回転（時計回り）
    const firstId = winners[0];
    const startIdx = this.players.findIndex((pl) => pl.id === firstId);
    this.players = [
      ...this.players.slice(startIdx),
      ...this.players.slice(0, startIdx),
    ];
    this.players.forEach((pl, i) => { pl.seatIndex = i; });
    this.setupOrder = [
      ...this.players.map((_, i) => i),
      ...this.players.map((_, i) => i).reverse(),
    ];
    this.setupStep = 0;
    this.currentPlayerIndex = 0;
    this.phase = 'setup_settlement';
    const orderStr = this.players.map((pl, i) => `${i + 1}.${pl.name}`).join(' → ');
    this.addLog(`👑 先手決定！順番：${orderStr}。${this.players[0].name} から初期開拓地を配置します！`);
    return this.lastDice;
  }

  // ---------------------------------------------------------------------------
  // 初期配置（スネーク順）
  // ---------------------------------------------------------------------------
  placeSetupSettlement(playerId, vertexId) {
    this.assertTurn(playerId);
    if (this.phase !== 'setup_settlement') throw new Error('今は初期開拓地の配置フェーズではありません');
    if (!this.isDistanceRuleOk(vertexId)) throw new Error('ここには開拓地を建てられません（距離ルール）');

    const p = this.currentPlayer();
    this._recordReviewMoment(p, 'setup', `setup_settlement:${vertexId}`, `🏠 初期開拓地 ${vertexSummary(this.board, vertexId)}`, { vertexId });
    this._pushUndo(p.id, '初期開拓地');
    const v = this.board.vertices[vertexId];
    v.owner = p.id;
    const isSecondRound = this.setupStep >= this.players.length;
    if (this.mode === 'ck' && isSecondRound) {
      // 騎士カタン：2つ目の初期配置は最初から都市（2点）！
      v.building = 'city';
      p.citiesLeft -= 1;
    } else {
      v.building = 'settlement';
      p.settlementsLeft -= 1;
    }
    this.lastSetupSettlementId = vertexId;

    // 2周目の初期開拓地（騎士カタンは初期都市）は隣接ヘクスから初期資源を1枚ずつ獲得
    if (isSecondRound) {
      const gained = [];
      for (const hid of v.hexIds) {
        const hex = this.board.hexes[hid];
        if (hex.terrain !== 'desert') {
          if (this.giveFromBank(p, hex.terrain, 1) > 0) {
            gained.push(RESOURCE_META[hex.terrain].icon + RESOURCE_META[hex.terrain].name);
          }
        }
      }
      this.addLog(`${this.mode === 'ck' ? '🏰' : '🏠'} ${p.name} が2つ目の${this.mode === 'ck' ? '初期都市' : '開拓地'}を配置（初期資源: ${gained.join('・') || 'なし'}）`);
    } else {
      this.addLog(`🏠 ${p.name} が1つ目の開拓地を配置`);
    }

    this.phase = 'setup_road';
  }

  placeSetupRoad(playerId, edgeId) {
    this.assertTurn(playerId);
    if (this.phase !== 'setup_road') throw new Error('今は初期街道の配置フェーズではありません');
    const valid = this.getValidSetupRoads(this.lastSetupSettlementId);
    if (!valid.includes(edgeId)) throw new Error('直前に建てた開拓地に隣接する辺を選んでください');

    const p = this.currentPlayer();
    const prevIdx = this.currentPlayerIndex;
    this._pushUndo(p.id, '初期街道');
    this.board.edges[edgeId].owner = p.id;
    p.roadsLeft -= 1;
    this.addLog(`🛤️ ${p.name} が初期街道を配置`);

    this.setupStep += 1;
    if (this.setupStep < this.setupOrder.length) {
      this.currentPlayerIndex = this.setupOrder[this.setupStep];
      this.phase = 'setup_settlement';
    } else {
      // 初期配置完了 ➔ 先手プレイヤーのターン開始
      this.currentPlayerIndex = 0;
      this.phase = 'pre_roll';
      this.turnNumber = 1;
      this.devCardPlayedThisTurn = false;
      this.addLog(`🎲 初期配置完了！第1ターン：${this.currentPlayer().name} の番です。`);
      this._recordProbHistory('開始', '初期配置完了');
    }
    // 手番が別の人に移ったときだけ取り消し履歴をクリア（最後の人の連続2手番・先手のロール前はそのまま取り消し可！）
    if (this.currentPlayerIndex !== prevIdx) {
      this._clearUndo();
    }
    this.updateLongestRoad();
  }

  // ---------------------------------------------------------------------------
  // サイコロ＆資源生産＆運カウンター計算
  // ---------------------------------------------------------------------------
  rollDice(playerId, forcedDice = null) {
    this.assertTurn(playerId);
    if (this.phase !== 'pre_roll') throw new Error('今はサイコロを振れません');
    this._clearUndo();

    const beforeProbs = predictWinProbs(this, VALUE_WEIGHTS);
    const d1 = forcedDice && forcedDice.d1 >= 1 && forcedDice.d1 <= 6
      ? Math.floor(forcedDice.d1)
      : (1 + Math.floor(Math.random() * 6));
    const d2 = forcedDice && forcedDice.d2 >= 1 && forcedDice.d2 <= 6
      ? Math.floor(forcedDice.d2)
      : (1 + Math.floor(Math.random() * 6));
    const sum = d1 + d2;
    this.rollSeq += 1;
    const p = this.currentPlayer();
    const eventFace = this.mode === 'ck'
      ? CK_EVENT_DIE_FACES[Math.floor(Math.random() * CK_EVENT_DIE_FACES.length)]
      : null;
    if (this.mode === 'ck') this.ck.lastEventDie = eventFace;
    this.lastDice = { d1, d2, sum, seq: this.rollSeq, rollerName: p.name, kind: 'turn', eventFace };
    this.totalRolls += 1;
    this.diceCounts[sum] += 1;

    this.rollHistory.push({ turn: this.turnNumber, roller: p.name, d1, d2, sum, eventFace });
    if (this.rollHistory.length > 50) this.rollHistory.shift();

    const evLabel = eventFace
      ? (eventFace === 'barbarian' ? ' / ⛵蛮族船' : ` / ${CK_TRACKS[eventFace].icon}${CK_TRACKS[eventFace].name}`)
      : '';
    this.addLog(`🎲 ${p.name} がサイコロを振った：赤${d1} ＋ 黄${d2} ＝ 【${sum}】${evLabel}`);

    // 騎士カタン：資源生産の前にイベントダイスを解決！
    if (this.mode === 'ck' && eventFace) {
      if (eventFace === 'barbarian') {
        this.ck.barbarianPos += 1;
        this.addLog(`⛵ 蛮族船が前進！（${this.ck.barbarianPos} / ${this.ck.barbarianMax}）`);
        if (this.ck.barbarianPos >= this.ck.barbarianMax) {
          this._resolveBarbarianAttack();
          if (this.phase === 'finished') return this.lastDice;
        }
      } else {
        // 商業(黄) / 科学(緑) / 政治(青)：対応Lv >= d1-1 (Lv1:赤1-2, Lv2:赤1-3, ..., Lv5:赤1-6) なら進歩カード獲得！
        for (const pl of this.players) {
          const lv = pl.cityTracks[eventFace] || 0;
          if (lv >= 1 && d1 <= lv + 1) {
            this._drawProgressCard(pl, eventFace);
          }
        }
      }
    }

    // 毎ロール、各プレイヤーの理論期待獲得数（非ブロックヘクス）を加算
    const expectedThisRoll = new Map();
    for (const pl of this.players) {
      let exp = 0;
      for (const v of this.board.vertices) {
        if (v.owner !== pl.id) continue;
        const mult = v.building === 'city' ? 2 : 1;
        for (const hid of v.hexIds) {
          const hex = this.board.hexes[hid];
          if (hex.terrain === 'desert' || !hex.number) continue;
          if (hid === this.board.robberHexId) continue;
          exp += mult * (DICE_PIPS[hex.number] / 36);
        }
      }
      expectedThisRoll.set(pl.id, exp);
      pl.luck.expectedGainedByDice += exp;
    }

    if (sum === 7) {
      // 期待値分だけ運スコアを更新（7は生産0）
      for (const pl of this.players) {
        pl.luck.luckScore = Math.round((pl.luck.actualGainedByDice - pl.luck.expectedGainedByDice) * 10) / 10;
      }

      // バースト上限（通常7枚、騎士カタンは城壁1個ごとに+2枚。交易品も手札枚数に含む）
      this.pendingDiscards = {};
      for (const pl of this.players) {
        const cnt = this.getPlayerHandCount(pl);
        const limit = this.mode === 'ck' ? 7 + (pl.cityWalls || 0) * 2 : 7;
        if (cnt > limit) {
          this.pendingDiscards[pl.id] = Math.floor(cnt / 2);
        }
      }
      this.postRobberPhase = 'main';
      if (Object.keys(this.pendingDiscards).length > 0) {
        const names = Object.keys(this.pendingDiscards)
          .map((id) => `${this.getPlayer(id).name}(${this.pendingDiscards[id]}枚)`)
          .join('、');
        this.addLog(`💥 7が出た！バースト発生：${names} は手札を半分捨ててください。`);
        this.phase = 'discard';
      } else if (this.mode === 'ck' && !this.ck.barbarianFirstAttackDone) {
        this.addLog(`⛵ 初回の蛮族襲来前のため、盗賊は移動しません。`);
        this.phase = 'main';
      } else {
        this.addLog(`🏴‍☠️ 7が出た！${p.name} は盗賊を移動させてください。`);
        this.phase = 'robber_move';
      }
      return this.lastDice;
    }

    // 2〜6, 8〜12: 資源（＆騎士カタンは都市から商品）生産
    const demands = {};
    RESOURCES.forEach((r) => { demands[r] = {}; });
    const commDemands = { cloth: {}, paper: {}, coin: {} };
    const TERRAIN_TO_COMM = { sheep: 'cloth', wood: 'paper', ore: 'coin' };

    const vertexGainMap = new Map(); // vertexId -> { vertexId, playerId, items: [{ key, amt }] }
    const addVertexGain = (vid, pid, key, amt) => {
      if (!vertexGainMap.has(vid)) vertexGainMap.set(vid, { vertexId: vid, playerId: pid, items: [] });
      const entry = vertexGainMap.get(vid);
      const ex = entry.items.find((x) => x.key === key);
      if (ex) ex.amt += amt;
      else entry.items.push({ key, amt });
    };

    for (const hex of this.board.hexes) {
      if (hex.number !== sum || hex.terrain === 'desert') continue;
      const isBlocked = hex.id === this.board.robberHexId;
      for (const vid of hex.vertexIds) {
        const v = this.board.vertices[vid];
        if (!v.owner) continue;
        const mult = v.building === 'city' ? 2 : 1;
        if (isBlocked) {
          const victim = this.getPlayer(v.owner);
          victim.luck.robberBlockedLoss += mult;
          continue;
        }
        if (this.mode === 'ck' && v.building === 'city' && TERRAIN_TO_COMM[hex.terrain]) {
          // 騎士カタン：木/羊/鉄の都市は資源1＋対応商品1を生産！
          demands[hex.terrain][v.owner] = (demands[hex.terrain][v.owner] || 0) + 1;
          const cm = TERRAIN_TO_COMM[hex.terrain];
          commDemands[cm][v.owner] = (commDemands[cm][v.owner] || 0) + 1;
          addVertexGain(vid, v.owner, hex.terrain, 1);
          addVertexGain(vid, v.owner, cm, 1);
        } else {
          demands[hex.terrain][v.owner] = (demands[hex.terrain][v.owner] || 0) + mult;
          addVertexGain(vid, v.owner, hex.terrain, mult);
        }
      }
    }

    const gainSummary = [];
    const gainedByPlayer = new Set();
    const gainsByPlayer = {};
    const recordGain = (pid, key, amt) => {
      if (!gainsByPlayer[pid]) gainsByPlayer[pid] = [];
      const ex = gainsByPlayer[pid].find((x) => x.key === key);
      if (ex) ex.amt += amt;
      else gainsByPlayer[pid].push({ key, amt });
    };

    for (const r of RESOURCES) {
      const entries = Object.entries(demands[r]);
      if (entries.length === 0) continue;
      const totalNeed = entries.reduce((s, [, amt]) => s + amt, 0);
      if (totalNeed <= this.bank[r] || entries.length === 1) {
        for (const [pid, amt] of entries) {
          const pl = this.getPlayer(pid);
          const got = this.giveFromBank(pl, r, amt);
          if (got > 0) {
            pl.luck.actualGainedByDice += got;
            gainedByPlayer.add(pid);
            recordGain(pid, r, got);
            gainSummary.push(`${pl.name}:${RESOURCE_META[r].icon}×${got}`);
          }
        }
      } else {
        this.addLog(`⚠️ 銀行の${RESOURCE_META[r].name}が不足しているため、今回は配布されませんでした。`);
      }
    }

    // 騎士カタン：商品配布＆科学Lv3(水道橋)効果
    if (this.mode === 'ck') {
      for (const cm of COMMODITIES) {
        for (const [pid, amt] of Object.entries(commDemands[cm])) {
          const pl = this.getPlayer(pid);
          const got = Math.min(this.bank[cm] || 0, amt);
          if (got > 0) {
            this.bank[cm] -= got;
            pl.commodities[cm] += got;
            pl.luck.actualGainedByDice += got;
            gainedByPlayer.add(pid);
            recordGain(pid, cm, got);
            gainSummary.push(`${pl.name}:${COMMODITY_META[cm].icon}×${got}`);
          }
        }
      }
      this.ck.pendingAqueduct = [];
      for (const pl of this.players) {
        if ((pl.cityTracks.science || 0) >= 3 && !gainedByPlayer.has(pl.id)) {
          if (pl.isBot) {
            // Bot は手札で一番少ない資源を自動獲得
            const leastRes = [...RESOURCES].sort((a, b) => pl.resources[a] - pl.resources[b])[0];
            if (this.giveFromBank(pl, leastRes, 1) > 0) {
              recordGain(pl.id, leastRes, 1);
              gainSummary.push(`${pl.name}(水道橋):${RESOURCE_META[leastRes].icon}×1`);
            }
          } else {
            // 人間プレイヤーは好きな資源1枚を自分で選べる！
            this.ck.pendingAqueduct.push(pl.id);
          }
        }
      }
    }

    this.lastDice.gainsByPlayer = gainsByPlayer;
    this.lastDice.gainVertices = [...vertexGainMap.values()];

    for (const pl of this.players) {
      pl.luck.luckScore = Math.round((pl.luck.actualGainedByDice - pl.luck.expectedGainedByDice) * 10) / 10;
    }

    this._recordWpaDelta(beforeProbs, 'dice', (pl, d) =>
      `第${this.turnNumber}T 出目【${sum}】：${pl.name} 勝率 ${d > 0 ? '+' : ''}${d}%`
    );
    this._recordProbHistory(p.name, `🎲 出目【${sum}】`);

    if (gainSummary.length > 0) {
      this.addLog(`📦 資源生産：${gainSummary.join(' / ')}`);
    } else {
      this.addLog(`💨 今回は誰も資源を獲得できませんでした。`);
    }

    if (this.mode === 'ck' && this.ck.pendingAqueduct.length > 0) {
      const aqNames = this.ck.pendingAqueduct.map((id) => this.getPlayer(id)?.name || '').join('・');
      this.addLog(`💧 水道橋（科学Lv3）発動！${aqNames} は好きな資源を1枚選んでください。`);
      this.phase = 'ck_aqueduct';
    } else {
      this.phase = 'main';
    }
    return this.lastDice;
  }

  // ---------------------------------------------------------------------------
  // 資源＋交易品の共通ヘルパー（騎士カタンでは交易品も手札・交渉・強奪対象）
  // ---------------------------------------------------------------------------
  _tradableKeys() {
    return this.mode === 'ck' ? [...RESOURCES, ...COMMODITIES] : RESOURCES;
  }

  _cardMeta(key) {
    return RESOURCE_META[key] || COMMODITY_META[key] || { name: key, icon: '🃏' };
  }

  _getCardCount(p, key) {
    if (COMMODITIES.includes(key)) return (p.commodities && p.commodities[key]) || 0;
    return (p.resources && p.resources[key]) || 0;
  }

  _addCard(p, key, delta) {
    if (COMMODITIES.includes(key)) {
      p.commodities[key] = (p.commodities[key] || 0) + delta;
    } else {
      p.resources[key] = (p.resources[key] || 0) + delta;
    }
  }

  getPlayerHandCount(p) {
    return totalCards(p.resources) + (this.mode === 'ck' ? totalCards(p.commodities) : 0);
  }

  _hasAllCards(p, map) {
    for (const k of this._tradableKeys()) {
      if (this._getCardCount(p, k) < (map[k] || 0)) return false;
    }
    return true;
  }

  // ---------------------------------------------------------------------------
  // 7バースト破棄・盗賊移動・強奪
  // ---------------------------------------------------------------------------
  discardResources(playerId, discards) {
    if (this.phase !== 'discard') throw new Error('今はバースト破棄フェーズではありません');
    const need = this.pendingDiscards[playerId];
    if (!need) throw new Error('あなたは破棄する必要がありません');

    const p = this.getPlayer(playerId);
    const keys = this._tradableKeys();
    let sum = 0;
    for (const k of keys) {
      const c = Math.max(0, Math.floor(discards[k] || 0));
      if (c > this._getCardCount(p, k)) throw new Error(`${this._cardMeta(k).name}の枚数が手札を超えています`);
      sum += c;
    }
    if (sum !== need) throw new Error(`合計 ${need} 枚ちょうど選んで捨ててください（現在 ${sum} 枚）`);

    const beforeProbs = predictWinProbs(this, VALUE_WEIGHTS);
    for (const k of keys) {
      const c = Math.max(0, Math.floor(discards[k] || 0));
      if (c > 0) {
        this._addCard(p, k, -c);
        this.bank[k] = (this.bank[k] || 0) + c;
      }
    }
    p.luck.burstLostCards += need;
    this._recordWpaDelta(beforeProbs, 'burst', (pl, d) =>
      `第${this.turnNumber}T 7バースト(${p.name}が${need}枚破棄)：${pl.name} 勝率 ${d > 0 ? '+' : ''}${d}%`
    );
    this._recordProbHistory(p.name, `💥 バースト破棄(${need}枚)`);
    delete this.pendingDiscards[playerId];
    this.addLog(`🗑️ ${p.name} がバーストで ${need} 枚破棄しました。`);

    if (Object.keys(this.pendingDiscards).length === 0) {
      if (this.mode === 'ck' && !this.ck.barbarianFirstAttackDone) {
        this.phase = 'main';
      } else {
        this.phase = 'robber_move';
        this.addLog(`🏴‍☠️ ${this.currentPlayer().name} は盗賊を移動させてください。`);
      }
    }
  }

  moveRobber(playerId, hexId) {
    this.assertTurn(playerId);
    if (this.phase !== 'robber_move') throw new Error('今は盗賊の移動フェーズではありません');
    if (hexId < 0 || hexId >= this.board.hexes.length) throw new Error('無効なヘクスです');
    if (hexId === this.board.robberHexId) throw new Error('現在と同じ場所には置けません。別のヘクスを選んでください');

    this.prevRobberHexId = this.board.robberHexId;
    this.board.robberHexId = hexId;
    const hex = this.board.hexes[hexId];
    const p = this.currentPlayer();
    const label = hex.terrain === 'desert' ? '砂漠' : `${RESOURCE_META[hex.terrain].name}(${hex.number})`;
    this.addLog(`🏴‍☠️ ${p.name} が盗賊を ${label} に移動！`);
    this._recordProbHistory(p.name, `🏴‍☠️ 盗賊移動(${label})`, p.id);

    // 隣接する他プレイヤー（手札1枚以上）を抽出
    const adjOwners = new Set();
    for (const vid of hex.vertexIds) {
      const v = this.board.vertices[vid];
      if (v.owner && v.owner !== p.id) {
        const op = this.getPlayer(v.owner);
        if (this.getPlayerHandCount(op) > 0) {
          adjOwners.add(v.owner);
        }
      }
    }

    const targets = [...adjOwners];
    if (this.mode === 'ck' && this.ck.bishopActive) {
      // 司教（公式ルール）：隣接する他プレイヤー全員から1枚ずつ奪う！
      if (targets.length === 0) {
        this.ck.bishopActive = false;
        this.phase = this.postRobberPhase;
      } else if (p.isBot) {
        this.ck.bishopActive = false;
        const stolenNames = [];
        for (const tid of targets) {
          const vic = this.getPlayer(tid);
          if (vic && this.getPlayerHandCount(vic) > 0) {
            this._executeSteal(p, vic);
            stolenNames.push(vic.name);
          }
        }
        if (stolenNames.length > 0) {
          this.addLog(`⛪ 司教の効果で ${p.name} が ${stolenNames.join('・')} 全員から1枚ずつ奪いました！`);
        }
        this.phase = this.postRobberPhase;
      } else {
        // 人間プレイヤーは盗賊と同じく1人ずつ自分でカードを引いて全員から奪える！
        this.stealTargets = targets;
        this.phase = 'robber_steal';
        this.addLog(`⛪ 司教発動！${p.name} は隣接する ${targets.length}人 から1枚ずつカードを引いてください。`);
      }
    } else if (targets.length === 0) {
      this.phase = this.postRobberPhase;
    } else if (targets.length === 1 && p.isBot) {
      // Bot の場合のみ対象1人なら即強奪（人間はカード選択エフェクトで選ぶ）
      this._executeSteal(p, this.getPlayer(targets[0]));
      this.phase = this.postRobberPhase;
    } else {
      this.stealTargets = targets;
      this.phase = 'robber_steal';
      this.addLog(`👉 ${p.name} は奪う相手・カードを選んでください。`);
    }
  }

  cancelRobberMove(playerId) {
    this.assertTurn(playerId);
    if (this.phase !== 'robber_steal') throw new Error('今は盗賊の場所を置き直せません');
    if (this.prevRobberHexId === null) throw new Error('戻せる場所がありません');
    this.board.robberHexId = this.prevRobberHexId;
    this.prevRobberHexId = null;
    this.stealTargets = [];
    this.phase = 'robber_move';
    this.addLog(`↩️ ${this.currentPlayer().name} が盗賊の配置をやり直します。`);
  }

  stealFrom(playerId, targetId) {
    this.assertTurn(playerId);
    if (this.phase !== 'robber_steal') throw new Error('今は強奪フェーズではありません');
    if (!this.stealTargets.includes(targetId)) throw new Error('その相手からは奪えません');

    const thief = this.currentPlayer();
    const victim = this.getPlayer(targetId);
    const stolenResource = this._executeSteal(thief, victim);

    if (this.mode === 'ck' && this.ck.bishopActive) {
      // 司教：まだ奪っていない隣接相手が残っていれば続けて強奪！
      this.stealTargets = this.stealTargets.filter((id) => id !== targetId);
      this.prevRobberHexId = null; // 1人奪った後は盗賊位置のやり直し不可
      if (this.stealTargets.length === 0) {
        this.ck.bishopActive = false;
        this.phase = this.postRobberPhase;
      }
    } else {
      this.stealTargets = [];
      this.prevRobberHexId = null;
      this.phase = this.postRobberPhase;
    }
    return stolenResource;
  }

  _executeSteal(thief, victim) {
    const pool = [];
    for (const k of this._tradableKeys()) {
      const cnt = this._getCardCount(victim, k);
      for (let i = 0; i < cnt; i++) pool.push(k);
    }
    if (pool.length === 0) return null;
    const beforeProbs = predictWinProbs(this, VALUE_WEIGHTS);
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const meta = this._cardMeta(picked);
    this._addCard(victim, picked, -1);
    this._addCard(thief, picked, 1);

    victim.luck.stolenFromCount += 1;
    victim.luck.stolenFromCards += 1;
    thief.luck.stoleCards += 1;
    this._recordWpaDelta(beforeProbs, 'steal', (pl, d) =>
      `第${this.turnNumber}T 盗賊強奪(${thief.name}←${victim.name}・${meta.icon})：${pl.name} 勝率 ${d > 0 ? '+' : ''}${d}%`
    );
    this._recordProbHistory(thief.name, `🏴‍☠️ ${victim.name}から${meta.icon}強奪`);
    this._emitEvent(
      'stolen',
      '😱',
      '盗賊に奪われた！',
      `${thief.name} に ${meta.icon}${meta.name} を1枚奪われました…`,
      'red',
      { victimId: victim.id, onlyVictim: true, shake: true }
    );
    this.addLog(`💰 ${thief.name} が ${victim.name} からカードを1枚奪いました！`);
    return picked;
  }

  // ---------------------------------------------------------------------------
  // 建設（街道・開拓地・都市）
  // ---------------------------------------------------------------------------
  buildRoad(playerId, edgeId, isFree = false) {
    this.assertTurn(playerId);
    if (isFree) {
      if (this.phase !== 'road_building') throw new Error('街道建設カードの効果中ではありません');
    } else {
      if (this.phase !== 'main') throw new Error('メインフェーズでのみ建設できます');
    }

    const p = this.currentPlayer();
    if (p.roadsLeft <= 0) throw new Error('街道コマが残っていません（上限15本）');
    const valid = this.getValidRoads(p.id);
    if (!valid.includes(edgeId)) throw new Error('そこには街道を建設できません');

    if (!isFree) {
      if (!hasResources(p.resources, BUILD_COSTS.road)) throw new Error('資源が足りません');
      this._recordReviewMoment(p, 'main', `build_road:${edgeId}`, `🛤️ 街道建設 (辺#${edgeId})`, { edgeId });
      this._pushUndo(p.id, '街道建設');
      this.payToBank(p, BUILD_COSTS.road);
    } else {
      this._clearUndo();
    }
    this.board.edges[edgeId].owner = p.id;
    p.roadsLeft -= 1;
    this.addLog(`🛤️ ${p.name} が街道を建設しました。`);

    this.updateLongestRoad();
    this._recordProbHistory(p.name, '🛤️ 街道建設', p.id);

    if (isFree) {
      this.freeRoadsToPlace -= 1;
      if (this.freeRoadsToPlace <= 0 || this.getValidRoads(p.id).length === 0) {
        this.freeRoadsToPlace = 0;
        this.phase = this.postRobberPhase; // 街道建設前に戻る（通常は main or pre_roll）
      }
    }
    this.checkVictory();
  }

  buildSettlement(playerId, vertexId) {
    this.assertTurn(playerId);
    if (this.phase !== 'main') throw new Error('メインフェーズでのみ建設できます');

    const p = this.currentPlayer();
    if (p.settlementsLeft <= 0) throw new Error('開拓地コマが残っていません（上限5個）');
    const valid = this.getValidSettlements(p.id);
    if (!valid.includes(vertexId)) throw new Error('そこには開拓地を建設できません');
    if (!hasResources(p.resources, BUILD_COSTS.settlement)) throw new Error('資源が足りません');

    this._recordReviewMoment(p, 'main', `build_settlement:${vertexId}`, `🏠 開拓地 ${vertexSummary(this.board, vertexId)}`, { vertexId });
    this._pushUndo(p.id, '開拓地建設');
    this.payToBank(p, BUILD_COSTS.settlement);
    const v = this.board.vertices[vertexId];
    v.owner = p.id;
    v.building = 'settlement';
    p.settlementsLeft -= 1;
    this.addLog(`🏠 ${p.name} が開拓地を建設しました！`);

    // 相手の街道を分断した可能性があるため最長交易路を再計算
    this.updateLongestRoad();
    this._recordProbHistory(p.name, '🏠 開拓地建設', p.id);
    this.checkVictory();
  }

  buildCity(playerId, vertexId) {
    this.assertTurn(playerId);
    if (this.phase !== 'main') throw new Error('メインフェーズでのみ建設できます');

    const p = this.currentPlayer();
    if (p.citiesLeft <= 0) throw new Error('都市コマが残っていません（上限4個）');
    const valid = this.getValidCities(p.id);
    if (!valid.includes(vertexId)) throw new Error('自分の開拓地を選んで都市にアップグレードしてください');
    if (!hasResources(p.resources, BUILD_COSTS.city)) throw new Error('資源が足りません');

    this._recordReviewMoment(p, 'main', `build_city:${vertexId}`, `🏰 都市化 ${vertexSummary(this.board, vertexId)}`, { vertexId });
    this._pushUndo(p.id, '都市化');
    this.payToBank(p, BUILD_COSTS.city);
    const v = this.board.vertices[vertexId];
    v.building = 'city';
    p.citiesLeft -= 1;
    p.settlementsLeft += 1; // 開拓地コマが手元に戻る
    this.addLog(`🏰 ${p.name} が開拓地を都市にアップグレードしました！`);
    this._emitEvent('city', '🏰', '都市建設！', `${p.name} が都市にアップグレード（生産力2倍）`, 'gold');
    this._recordProbHistory(p.name, '🏰 都市建設', p.id);

    this.checkVictory();
  }

  // ---------------------------------------------------------------------------
  // 発展カード（購入＆使用）
  // ---------------------------------------------------------------------------
  buyDevCard(playerId) {
    this.assertTurn(playerId);
    if (this.phase !== 'main') throw new Error('メインフェーズでのみ購入できます');
    if (this.devDeck.length === 0) throw new Error('発展カードの山札が空です');

    const p = this.currentPlayer();
    this._recordReviewMoment(p, 'main', 'buy_dev_card', '🃏 発展カード購入', null);
    const beforeProbs = predictWinProbs(this, VALUE_WEIGHTS);
    this.payToBank(p, BUILD_COSTS.devCard);
    this._clearUndo(); // 山札を引いた後は取り消し不可
    const type = this.devDeck.pop();
    p.devCards.push({
      id: this.devCardSeq++,
      type,
      boughtTurn: this.turnNumber,
      played: false,
    });
    this._recordWpaDelta(beforeProbs, 'dev', (pl, d) =>
      `第${this.turnNumber}T 発展カード引き(${p.name})：${pl.name} 勝率 ${d > 0 ? '+' : ''}${d}%`
    );
    this._recordProbHistory(p.name, '🃏 発展カード購入', p.id);
    this.addLog(`🃏 ${p.name} が発展カードを1枚購入しました（残り山札: ${this.devDeck.length}枚）。`);
    this.checkVictory();
  }

  playDevCard(playerId, cardId, payload = {}) {
    this.assertTurn(playerId);
    if (this.phase !== 'pre_roll' && this.phase !== 'main') {
      throw new Error('今は発展カードを使えません');
    }
    if (this.devCardPlayedThisTurn) {
      throw new Error('発展カードは1ターンに1枚しか使えません');
    }

    const p = this.currentPlayer();
    const card = p.devCards.find((c) => c.id === cardId && !c.played);
    if (!card) throw new Error('その発展カードは使用できません');
    if (card.type === 'vp') throw new Error('勝利点カードは自動で勝利点に加算されます');
    if (card.boughtTurn === this.turnNumber) {
      throw new Error('購入した同じターンには使用できません（次のターンから使えます）');
    }

    card.played = true;
    this.devCardPlayedThisTurn = true;
    this._clearUndo(); // 発展カード使用後は取り消し不可
    const prevPhase = this.phase;

    if (card.type === 'knight') {
      p.knightsPlayed += 1;
      this.addLog(`⚔️ ${p.name} が【騎士】を使用！（累計 ${p.knightsPlayed} 枚）`);
      this._emitEvent('knight', '⚔️', '騎士発動！', `${p.name} が騎士を出撃（累計 ${p.knightsPlayed} 枚）`, 'red');
      this.updateLargestArmy();
      this._recordProbHistory(p.name, '⚔️ 騎士発動', p.id);
      this.postRobberPhase = prevPhase;
      this.phase = 'robber_move';
      this.checkVictory();
      return;
    }

    if (card.type === 'road_building') {
      const avail = Math.min(2, p.roadsLeft);
      if (avail <= 0 || this.getValidRoads(p.id).length === 0) {
        this.addLog(`🛤️ ${p.name} が【街道建設】を使用しましたが、建設可能な場所がありません。`);
        return;
      }
      this.freeRoadsToPlace = avail;
      this.postRobberPhase = prevPhase;
      this.phase = 'road_building';
      this.addLog(`🛤️ ${p.name} が【街道建設】を使用！無料で街道を ${avail} 本建設できます。`);
      this._emitEvent('road_building', '🛤️', '街道建設発動！', `${p.name} が無料で街道を ${avail} 本建設！`, 'blue');
      return;
    }

    if (card.type === 'year_of_plenty') {
      const { r1, r2 } = payload;
      if (!RESOURCES.includes(r1) || !RESOURCES.includes(r2)) {
        card.played = false;
        this.devCardPlayedThisTurn = false;
        throw new Error('獲得する資源を2つ選んでください');
      }
      this.giveFromBank(p, r1, 1);
      this.giveFromBank(p, r2, 1);
      this.addLog(`🎁 ${p.name} が【収穫】を使用！${RESOURCE_META[r1].icon}${RESOURCE_META[r1].name}・${RESOURCE_META[r2].icon}${RESOURCE_META[r2].name}を獲得。`);
      this._emitEvent('year_of_plenty', '🎁', '収穫発動！', `${p.name} が ${RESOURCE_META[r1].icon}${RESOURCE_META[r1].name}・${RESOURCE_META[r2].icon}${RESOURCE_META[r2].name} を獲得！`, 'emerald');
      this._recordProbHistory(p.name, `🎁 収穫(${RESOURCE_META[r1].icon}${RESOURCE_META[r2].icon})`, p.id);
      return;
    }

    if (card.type === 'monopoly') {
      const { resource } = payload;
      if (!RESOURCES.includes(resource)) {
        card.played = false;
        this.devCardPlayedThisTurn = false;
        throw new Error('独占する資源を1つ選んでください');
      }
      let totalTaken = 0;
      const victimCounts = {};
      for (const op of this.players) {
        if (op.id === p.id) continue;
        const cnt = op.resources[resource];
        if (cnt > 0) {
          op.resources[resource] = 0;
          p.resources[resource] += cnt;
          op.luck.monopolyLostCards += cnt;
          p.luck.monopolyGainedCards += cnt;
          victimCounts[op.id] = cnt;
          totalTaken += cnt;
        }
      }
      this.addLog(`👑 ${p.name} が【独占】を発動！全員から${RESOURCE_META[resource].icon}${RESOURCE_META[resource].name}を計 ${totalTaken} 枚回収！`);
      this._emitEvent(
        'monopoly',
        '👑',
        '独占発動！！',
        `${p.name} が全員から ${RESOURCE_META[resource].icon}${RESOURCE_META[resource].name} を計 ${totalTaken} 枚回収！`,
        'purple',
        {
          actorName: p.name,
          resLabel: `${RESOURCE_META[resource].icon}${RESOURCE_META[resource].name}`,
          victimCounts,
        }
      );
      this._recordProbHistory(p.name, `👑 独占(${RESOURCE_META[resource].icon}×${totalTaken})`, p.id);
      return;
    }
  }

  // ---------------------------------------------------------------------------
  // 貿易（銀行/港・プレイヤー間交渉）
  // ---------------------------------------------------------------------------
  getTradeRatios(playerId) {
    const ratios = {};
    const keys = this._tradableKeys();
    keys.forEach((k) => { ratios[k] = 4; });
    for (const v of this.board.vertices) {
      if (v.owner !== playerId || !v.harbor) continue;
      if (v.harbor.type === 'any') {
        for (const k of keys) {
          ratios[k] = Math.min(ratios[k], 3);
        }
      } else {
        ratios[v.harbor.type] = Math.min(ratios[v.harbor.type], 2);
      }
    }
    // 騎士カタン：商業Lv3（交易商ギルド）で交易品は2:1、商船団指定カードも今ターン2:1
    if (this.mode === 'ck') {
      const p = this.getPlayer(playerId);
      if (p && (p.cityTracks?.trade || 0) >= 3) {
        for (const cm of COMMODITIES) ratios[cm] = Math.min(ratios[cm], 2);
      }
      if (this.ck.merchantFleetCard && this.currentPlayer()?.id === playerId && ratios[this.ck.merchantFleetCard] !== undefined) {
        ratios[this.ck.merchantFleetCard] = Math.min(ratios[this.ck.merchantFleetCard], 2);
      }
    }
    return ratios;
  }

  bankTrade(playerId, giveResource, wantResource) {
    this.assertTurn(playerId);
    if (this.phase !== 'main') throw new Error('メインフェーズでのみ貿易できます');
    const keys = this._tradableKeys();
    if (!keys.includes(giveResource) || !keys.includes(wantResource)) {
      throw new Error('カードの指定が無効です');
    }
    if (giveResource === wantResource) throw new Error('異なるカードを選んでください');

    const p = this.currentPlayer();
    const ratio = this.getTradeRatios(p.id)[giveResource];
    const gMeta = this._cardMeta(giveResource);
    const wMeta = this._cardMeta(wantResource);
    if (this._getCardCount(p, giveResource) < ratio) {
      throw new Error(`${gMeta.name}が ${ratio} 枚必要です`);
    }
    if ((this.bank[wantResource] || 0) < 1) {
      throw new Error(`銀行に${wMeta.name}が残っていません`);
    }

    this._recordReviewMoment(p, 'main', `bank_trade:${giveResource}:${wantResource}`, `⚓ 貿易(${ratio}:1) ${gMeta.icon}→${wMeta.icon}`, null);
    this._pushUndo(p.id, `銀行/港貿易(${ratio}:1)`);
    this._addCard(p, giveResource, -ratio);
    this.bank[giveResource] = (this.bank[giveResource] || 0) + ratio;
    this.bank[wantResource] -= 1;
    this._addCard(p, wantResource, 1);
    this.addLog(`⚓ ${p.name} が銀行/港貿易（${ratio}:1）：${gMeta.icon}×${ratio} ➔ ${wMeta.icon}×1`);
    this._recordProbHistory(p.name, `⚓ 銀行貿易(${gMeta.icon}→${wMeta.icon})`, p.id);
  }

  proposeTrade(playerId, give, want, targetId = null) {
    if (this.phase === 'finished') throw new Error('ゲームはすでに終了しています');
    if (this.phase !== 'main') throw new Error('メインフェーズでのみ交渉できます');
    if (this.activeTrade) throw new Error('現在進行中の交渉が終わるまで待ってください');
    const p = this.getPlayer(playerId);
    if (!p) throw new Error('プレイヤーが見つかりません');
    const cur = this.currentPlayer();
    const isMyTurn = cur.id === playerId;
    if (isMyTurn) this._clearUndo(); // 自分の番に交渉を始めたら直前までの操作は取り消し不可

    // 相手のターンの場合は、現在の手番プレイヤー宛にのみ交渉を提案できる（公式ルール）
    if (!isMyTurn) {
      targetId = cur.id;
    }

    const keys = this._tradableKeys();
    const cleanGive = {};
    const cleanWant = {};
    let sumGive = 0;
    let sumWant = 0;
    for (const k of keys) {
      cleanGive[k] = Math.max(0, Math.floor(give[k] || 0));
      cleanWant[k] = Math.max(0, Math.floor(want[k] || 0));
      if (cleanGive[k] > this._getCardCount(p, k)) throw new Error('手札にないカードは提示できません');
      sumGive += cleanGive[k];
      sumWant += cleanWant[k];
    }
    if (sumGive === 0 || sumWant === 0) {
      throw new Error('あげるカードとほしいカードをそれぞれ1枚以上指定してください');
    }

    let targetName = null;
    const responses = {};
    if (targetId) {
      const target = this.getPlayer(targetId);
      if (!target || target.id === p.id) throw new Error('指定した相手が無効です');
      targetName = target.name;
      responses[target.id] = 'pending';
    } else {
      for (const op of this.players) {
        if (op.id !== p.id) responses[op.id] = 'pending';
      }
    }

    this.activeTrade = {
      id: this.tradeSeq++,
      fromId: p.id,
      fromName: p.name,
      targetId: targetId || null,
      targetName,
      give: cleanGive,
      want: cleanWant,
      responses,
    };

    const gStr = keys.filter((k) => cleanGive[k] > 0).map((k) => `${this._cardMeta(k).icon}×${cleanGive[k]}`).join(' ');
    const wStr = keys.filter((k) => cleanWant[k] > 0).map((k) => `${this._cardMeta(k).icon}×${cleanWant[k]}`).join(' ');
    const toLabel = targetName ? `（${targetName} 宛）` : '（全員宛）';
    this.addLog(`🤝 ${p.name} が交換を提案${toLabel}：【出す】${gStr} ⇄ 【希望】${wStr}`);
  }

  respondTrade(playerId, accept) {
    if (!this.activeTrade) throw new Error('現在進行中の交渉はありません');
    if (playerId === this.activeTrade.fromId) throw new Error('提案者本人は応答できません');
    if (this.activeTrade.targetId && this.activeTrade.targetId !== playerId) {
      throw new Error('この提案は別のプレイヤー宛です');
    }
    const p = this.getPlayer(playerId);
    if (!p) throw new Error('プレイヤーが見つかりません');

    if (accept) {
      if (!this._hasAllCards(p, this.activeTrade.want)) {
        throw new Error('相手の希望するカードが足りません');
      }
      this.activeTrade.responses[playerId] = 'accepted';
    } else {
      this.activeTrade.responses[playerId] = 'declined';
      // 1人宛の提案（相手ターン中の逆提案など）が辞退されたら即クリア
      if (this.activeTrade.targetId === playerId) {
        this.addLog(`❌ ${p.name} が ${this.activeTrade.fromName} からの交渉を辞退しました。`);
        this.activeTrade = null;
      }
    }
  }

  confirmTrade(playerId, targetId) {
    if (this.phase !== 'main') throw new Error('メインフェーズでのみ交換を確定できます');
    if (!this.activeTrade || this.activeTrade.fromId !== playerId) {
      throw new Error('確定できる交渉がありません');
    }
    if (this.activeTrade.responses[targetId] !== 'accepted') {
      throw new Error('そのプレイヤーはまだ承諾していません');
    }
    const proposer = this.getPlayer(playerId);
    const partner = this.getPlayer(targetId);
    if (!proposer || !partner) throw new Error('プレイヤーが見つかりません');
    if (!this._hasAllCards(proposer, this.activeTrade.give) || !this._hasAllCards(partner, this.activeTrade.want)) {
      throw new Error('カードが不足しているため交換できません');
    }

    for (const k of this._tradableKeys()) {
      const gAmt = this.activeTrade.give[k] || 0;
      const wAmt = this.activeTrade.want[k] || 0;
      if (gAmt > 0) { this._addCard(proposer, k, -gAmt); this._addCard(partner, k, gAmt); }
      if (wAmt > 0) { this._addCard(partner, k, -wAmt); this._addCard(proposer, k, wAmt); }
    }
    this.addLog(`✅ 交換成立！ ${proposer.name} ⇄ ${partner.name}`);
    this._recordProbHistory(proposer.name, `🤝 ${partner.name}と交換成立`, proposer.id);
    this.activeTrade = null;
  }

  cancelTrade(playerId) {
    if (!this.activeTrade || this.activeTrade.fromId !== playerId) return;
    this.activeTrade = null;
  }

  // ---------------------------------------------------------------------------
  // ターン終了
  // ---------------------------------------------------------------------------
  endTurn(playerId) {
    this.assertTurn(playerId);
    if (this.phase !== 'main') throw new Error('サイコロを振ってメインフェーズを完了してからターンを終了してください');
    this._recordReviewMoment(this.currentPlayer(), 'main', 'end_turn', '⏭️ 温存してターン終了', null);
    this.activeTrade = null;
    this._clearUndo();
    if (this.mode === 'ck') {
      this.ck.merchantFleetCard = null;
      this.ck.bishopActive = false;
      this.ck.freeKnightLevel = 0;
    }
    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
    if (this.currentPlayerIndex === 0) this.turnNumber += 1;
    this.phase = 'pre_roll';
    this.devCardPlayedThisTurn = false;
    this.addLog(`➡️ ${this.currentPlayer().name} のターンです。`);
  }

  // ---------------------------------------------------------------------------
  // 最長交易路（厳密DFS）＆ 最大騎士力 ＆ 勝利判定
  // ---------------------------------------------------------------------------
  computeLongestRoad(playerId) {
    const ownedEdges = this.board.edges.filter((e) => e.owner === playerId);
    if (ownedEdges.length === 0) return 0;

    // 頂点ごとの隣接エッジ（自分が所有する街道のみ）
    const adj = new Map();
    for (const e of ownedEdges) {
      if (!adj.has(e.v1)) adj.set(e.v1, []);
      if (!adj.has(e.v2)) adj.set(e.v2, []);
      adj.get(e.v1).push(e);
      adj.get(e.v2).push(e);
    }

    let best = 0;
    const used = new Set();

    const dfs = (vid, length) => {
      if (length > best) best = length;
      const list = adj.get(vid) || [];
      for (const e of list) {
        if (used.has(e.id)) continue;
        const nextV = e.v1 === vid ? e.v2 : e.v1;
        used.add(e.id);
        const nextVObj = this.board.vertices[nextV];
        const blockedByEnemy =
          (nextVObj.owner !== null && nextVObj.owner !== playerId) ||
          (nextVObj.knight && nextVObj.knight.owner !== playerId);
        if (blockedByEnemy) {
          // 相手の開拓地・都市・騎士で街道が分断される（この辺まではカウント可、先へは進めない）
          if (length + 1 > best) best = length + 1;
        } else {
          dfs(nextV, length + 1);
        }
        used.delete(e.id);
      }
    };

    for (const vid of adj.keys()) {
      // 相手の建物がある頂点からも「端点として」スタートできる
      dfs(vid, 0);
    }
    return best;
  }

  updateLongestRoad(silent = false) {
    for (const p of this.players) {
      p.longestRoadLength = this.computeLongestRoad(p.id);
    }

    // 現在の保持者が5未満になった、または誰かに上回られた場合の公式ルール処理
    let maxLen = 0;
    for (const p of this.players) {
      if (p.longestRoadLength > maxLen) maxLen = p.longestRoadLength;
    }

    if (maxLen < 5) {
      this.longestRoadHolder = null;
      this.longestRoadBest = 4;
      return;
    }

    const currentHolderObj = this.longestRoadHolder ? this.getPlayer(this.longestRoadHolder) : null;
    if (currentHolderObj && currentHolderObj.longestRoadLength >= 5 && currentHolderObj.longestRoadLength >= maxLen) {
      this.longestRoadBest = currentHolderObj.longestRoadLength;
      return;
    }

    const topPlayers = this.players.filter((p) => p.longestRoadLength === maxLen);
    if (topPlayers.length === 1) {
      const winner = topPlayers[0];
      if (this.longestRoadHolder !== winner.id) {
        this.longestRoadHolder = winner.id;
        if (!silent) {
          this.addLog(`🛣️ ${winner.name} が【最長交易路】を獲得！（${maxLen}本 / +2 VP）`);
          this._emitEvent('longest_road', '🛣️', '最長交易路 獲得！', `${winner.name}（${maxLen}本 / +2 勝利点）`, 'gold');
        }
      }
      this.longestRoadBest = maxLen;
    } else {
      // 分断による同率1位の場合は保持者なし
      this.longestRoadHolder = null;
      this.longestRoadBest = 4;
    }
  }

  updateLargestArmy(silent = false) {
    const p = this.currentPlayer();
    if (p.knightsPlayed >= 3 && p.knightsPlayed > this.largestArmyBest) {
      if (this.largestArmyHolder !== p.id) {
        this.largestArmyHolder = p.id;
        if (!silent) {
          this.addLog(`⚔️ ${p.name} が【最大騎士力】を獲得！（騎士 ${p.knightsPlayed} 枚 / +2 VP）`);
          this._emitEvent('largest_army', '🏆⚔️', '最大騎士力 獲得！', `${p.name}（騎士 ${p.knightsPlayed} 枚 / +2 勝利点）`, 'gold');
        }
      }
      this.largestArmyBest = p.knightsPlayed;
    }
  }

  getVPBreakdown(playerId, includeHiddenVP = false) {
    let settlements = 0;
    let cities = 0;
    for (const v of this.board.vertices) {
      if (v.owner === playerId) {
        if (v.building === 'city') cities += 1;
        else if (v.building === 'settlement') settlements += 1;
      }
    }
    const longestRoad = this.longestRoadHolder === playerId ? 2 : 0;
    const largestArmy = this.mode === 'ck' ? 0 : (this.largestArmyHolder === playerId ? 2 : 0);
    const p = this.getPlayer(playerId);
    const vpCards = includeHiddenVP && p ? p.devCards.filter((c) => c.type === 'vp').length : 0;
    let metropolisVP = 0;
    if (this.mode === 'ck') {
      for (const tk of ['trade', 'science', 'politics']) {
        if (this.ck.metropolis[tk]?.ownerId === playerId) metropolisVP += 2;
      }
    }
    const defenderVP = this.mode === 'ck' && p ? (p.defenderVP || 0) : 0;
    const progressVP = this.mode === 'ck' && p ? (p.progressVP || 0) : 0;
    return {
      settlements,      // 個数（×1点）
      cities,           // 個数（×2点）
      longestRoad,      // 0 or 2
      largestArmy,      // 0 or 2
      vpCards,          // 0+
      metropolisVP,     // 0, 2, 4, 6
      defenderVP,       // 0+
      progressVP,       // 0+
      total: settlements + cities * 2 + longestRoad + largestArmy + vpCards + metropolisVP + defenderVP + progressVP,
    };
  }

  calcVP(playerId, includeHiddenVP = false) {
    return this.getVPBreakdown(playerId, includeHiddenVP).total;
  }

  checkVictory() {
    const p = this.currentPlayer();
    const totalVP = this.calcVP(p.id, true);
    if (totalVP >= this.winningVP) {
      this.phase = 'finished';
      this.winnerId = p.id;
      this.activeTrade = null;
      this._clearUndo();
      this.addLog(`🏆🎉 ${p.name} が勝利点 ${totalVP} 点（目標${this.winningVP}点）に到達し、カタン島を制覇しました！！`);
      this._recordProbHistory(p.name, '🏆 優勝！');
    }
  }

  // ===========================================================================
  // ⚔️ 騎士カタン（都市と騎士 / Cities & Knights）専用ロジック
  // ===========================================================================
  _getActiveKnightStrength(playerId) {
    let sum = 0;
    for (const v of this.board.vertices) {
      if (v.knight && v.knight.owner === playerId && v.knight.active) {
        sum += v.knight.level;
      }
    }
    return sum;
  }

  _drawProgressCard(player, track) {
    const deck = this.ck.progressDecks[track];
    if (!deck || deck.length === 0) return null;
    const type = deck.pop();
    const meta = CK_PROGRESS_META[type];
    if (!meta) return null;

    if (meta.isVP) {
      player.progressVP += 1;
      this.addLog(`🏆 ${player.name} が【${meta.icon}${meta.name}】を獲得（即時 +1 VP！）`);
      this._emitEvent('progress_vp', meta.icon, `${meta.name} 獲得！`, `${player.name} が勝利点 +1 VP を獲得！`, 'gold');
      return { type, meta };
    }
    if (player.progressCards.length >= 4) {
      this.addLog(`🃏 ${player.name} の進歩カードが上限(4枚)のため、獲得をスキップしました。`);
      return null;
    }
    const card = { id: this.devCardSeq++, type, track, meta };
    player.progressCards.push(card);
    this.addLog(`${CK_TRACKS[track].icon} ${player.name} が${CK_TRACKS[track].name}の進歩カードを獲得！`);
    return card;
  }

  _resolveBarbarianAttack() {
    this.ck.barbarianPos = 0;
    this.ck.barbarianFirstAttackDone = true;

    let totalCities = 0;
    for (const v of this.board.vertices) {
      if (v.owner && v.building === 'city') totalCities += 1;
    }
    let totalKnights = 0;
    const strByPid = {};
    for (const pl of this.players) {
      const s = this._getActiveKnightStrength(pl.id);
      strByPid[pl.id] = s;
      totalKnights += s;
    }

    if (totalKnights >= totalCities) {
      // 防衛成功！
      const maxStr = Math.max(...Object.values(strByPid));
      const topDefenders = this.players.filter((pl) => strByPid[pl.id] === maxStr && maxStr > 0);
      if (topDefenders.length === 1) {
        const hero = topDefenders[0];
        hero.defenderVP += 1;
        this.addLog(`🛡️ 蛮族撃退！（騎士力 ${totalKnights} ≧ 都市 ${totalCities}）${hero.name} が【カタンの守護者】(+1 VP)を獲得！`);
        this._emitEvent('barbarian_win', '🛡️', '蛮族撃退！！', `騎士力 ${totalKnights} vs 蛮族 ${totalCities}｜${hero.name} が守護者(+1VP)！`, 'emerald');
      } else {
        for (const pl of topDefenders) {
          this._drawProgressCard(pl, ['trade', 'science', 'politics'][Math.floor(Math.random() * 3)]);
        }
        this.addLog(`🛡️ 蛮族撃退！（騎士力 ${totalKnights} ≧ 都市 ${totalCities}）同率最多の防衛者に進歩カード授与！`);
        this._emitEvent('barbarian_win', '🛡️', '蛮族撃退！', `騎士力 ${totalKnights} vs 蛮族 ${totalCities}｜防衛成功！`, 'emerald');
      }
    } else {
      // 防衛失敗：メトロポリス以外の都市を持つプレイヤーのうち、最小騎士戦力の全員が都市1つを格下げ！
      const vulnerable = this.players.filter((pl) =>
        this.board.vertices.some((v) => v.owner === pl.id && v.building === 'city' && !v.metropolis)
      );
      if (vulnerable.length > 0) {
        const minStr = Math.min(...vulnerable.map((pl) => strByPid[pl.id]));
        const victims = vulnerable.filter((pl) => strByPid[pl.id] === minStr);
        const vNames = [];
        for (const vic of victims) {
          const cityV = this.board.vertices.find((v) => v.owner === vic.id && v.building === 'city' && !v.metropolis);
          if (cityV) {
            cityV.building = 'settlement';
            if (cityV.cityWall) {
              cityV.cityWall = false;
              vic.cityWalls = Math.max(0, vic.cityWalls - 1);
            }
            vic.citiesLeft += 1;
            vic.settlementsLeft = Math.max(0, vic.settlementsLeft - 1);
            vNames.push(vic.name);
          }
        }
        this.addLog(`🔥 蛮族襲来・防衛失敗！（騎士力 ${totalKnights} < 都市 ${totalCities}）${vNames.join('・')} の都市が破壊され開拓地に格下げ！`);
        this._emitEvent('barbarian_lose', '🔥⛵', '蛮族襲来・都市破壊！', `騎士力 ${totalKnights} < 蛮族 ${totalCities}｜${vNames.join('・')} の都市が陥落…`, 'red');
      }
    }

    // 襲来後、全騎士は非活性に戻る
    for (const v of this.board.vertices) {
      if (v.knight) v.knight.active = false;
    }
    this.checkVictory();
  }

  getValidKnightSpots(playerId) {
    if (this.mode !== 'ck') return [];
    const p = this.getPlayer(playerId);
    if (!p || (p.knightsLeft[1] || 0) <= 0 || !hasResources(p.resources, CK_COSTS.knight)) return [];
    const spots = [];
    for (const v of this.board.vertices) {
      if (v.owner !== null || v.knight !== null) continue;
      const touchesOwnRoad = v.edgeIds.some((eid) => this.board.edges[eid].owner === playerId);
      if (touchesOwnRoad) spots.push(v.id);
    }
    return spots;
  }

  getValidActivateKnights(playerId) {
    if (this.mode !== 'ck') return [];
    const p = this.getPlayer(playerId);
    if (!p || !hasResources(p.resources, CK_COSTS.activate)) return [];
    return this.board.vertices
      .filter((v) => v.knight && v.knight.owner === playerId && !v.knight.active)
      .map((v) => v.id);
  }

  getValidPromoteKnights(playerId) {
    if (this.mode !== 'ck') return [];
    const p = this.getPlayer(playerId);
    if (!p || !hasResources(p.resources, CK_COSTS.promote)) return [];
    return this.board.vertices
      .filter((v) => {
        if (!v.knight || v.knight.owner !== playerId) return false;
        if (v.knight.level >= 3) return false;
        if (v.knight.level === 2 && (p.cityTracks.politics || 0) < 3) return false; // 強騎士は政治Lv3必須
        const nextLv = v.knight.level + 1;
        return (p.knightsLeft[nextLv] || 0) > 0 && v.knight.promotedTurn !== this.turnNumber;
      })
      .map((v) => v.id);
  }

  getValidChaseRobberKnights(playerId) {
    if (this.mode !== 'ck' || !this.ck.barbarianFirstAttackDone) return [];
    const robberHex = this.board.hexes[this.board.robberHexId];
    if (!robberHex) return [];
    return robberHex.vertexIds.filter((vid) => {
      const k = this.board.vertices[vid].knight;
      return k && k.owner === playerId && k.active && k.placedTurn < this.turnNumber;
    });
  }

  getValidCityWalls(playerId) {
    if (this.mode !== 'ck') return [];
    const p = this.getPlayer(playerId);
    if (!p || p.cityWalls >= 3 || !hasResources(p.resources, CK_COSTS.cityWall)) return [];
    return this.board.vertices
      .filter((v) => v.owner === playerId && v.building === 'city' && !v.cityWall)
      .map((v) => v.id);
  }

  buildKnight(playerId, vertexId) {
    this.assertTurn(playerId);
    if (this.mode !== 'ck' || this.phase !== 'main') throw new Error('騎士カタンのメインフェーズのみ騎士を雇用できます');
    if (!this.getValidKnightSpots(playerId).includes(vertexId)) throw new Error('そこには騎士を配置できません');
    const p = this.currentPlayer();
    this.payToBank(p, CK_COSTS.knight);
    this._clearUndo();
    p.knightsLeft[1] -= 1;
    this.board.vertices[vertexId].knight = {
      owner: playerId,
      level: 1,
      active: false,
      placedTurn: this.turnNumber,
      promotedTurn: -1,
    };
    this.updateLongestRoad();
    this.addLog(`🛡️ ${p.name} が弱騎士(Lv1)を配置しました！`);
    this._recordProbHistory(p.name, '🛡️ 騎士雇用(Lv1)', p.id);
  }

  activateKnight(playerId, vertexId) {
    this.assertTurn(playerId);
    if (this.mode !== 'ck' || this.phase !== 'main') throw new Error('今は騎士を活性化できません');
    const v = this.board.vertices[vertexId];
    if (!v?.knight || v.knight.owner !== playerId || v.knight.active) throw new Error('活性化できる自分の騎士を選んでください');
    const p = this.currentPlayer();
    this._pushUndo(p.id, `騎士活性化(Lv${v.knight.level})`);
    this.payToBank(p, CK_COSTS.activate);
    v.knight.active = true;
    this.addLog(`⚔️ ${p.name} が騎士(Lv${v.knight.level})を活性化！`);
    this._recordProbHistory(p.name, `⚔️ 騎士活性化(Lv${v.knight.level})`, p.id);
  }

  promoteKnight(playerId, vertexId) {
    this.assertTurn(playerId);
    if (this.mode !== 'ck' || this.phase !== 'main') throw new Error('今は騎士を昇格できません');
    if (!this.getValidPromoteKnights(playerId).includes(vertexId)) throw new Error('昇格条件を満たしていません（強騎士には政治Lv3が必要）');
    const p = this.currentPlayer();
    const k = this.board.vertices[vertexId].knight;
    this._pushUndo(p.id, `騎士昇格(Lv${k.level + 1})`);
    this.payToBank(p, CK_COSTS.promote);
    p.knightsLeft[k.level] += 1;
    k.level += 1;
    p.knightsLeft[k.level] -= 1;
    k.promotedTurn = this.turnNumber;
    this.addLog(`⬆️ ${p.name} が騎士を Lv${k.level} へ昇格しました！`);
    this._recordProbHistory(p.name, `⬆️ 騎士昇格(Lv${k.level})`, p.id);
  }

  // 活性騎士が自分の街道を辿って移動できる頂点一覧（空き頂点 or 相手のより弱い騎士）
  getValidKnightMoveTargets(playerId, fromVertexId) {
    if (this.mode !== 'ck') return [];
    const srcV = this.board.vertices[fromVertexId];
    if (!srcV?.knight || srcV.knight.owner !== playerId || !srcV.knight.active) return [];
    const myLv = srcV.knight.level;

    const visited = new Set([fromVertexId]);
    const queue = [fromVertexId];
    const targets = [];

    while (queue.length > 0) {
      const curId = queue.shift();
      const curV = this.board.vertices[curId];
      for (const eid of curV.edgeIds) {
        const e = this.board.edges[eid];
        if (e.owner !== playerId) continue;
        const nextId = e.v1 === curId ? e.v2 : e.v1;
        if (visited.has(nextId)) continue;
        visited.add(nextId);
        const nv = this.board.vertices[nextId];
        if (nv.owner !== null) {
          // 自分の建物なら通過可（配置不可）、相手の建物なら通過不可
          if (nv.owner === playerId) queue.push(nextId);
        } else if (nv.knight !== null) {
          if (nv.knight.owner === playerId) {
            queue.push(nextId);
          } else if (nv.knight.level < myLv) {
            // 相手のより弱い騎士なら追い出して移動可能！
            targets.push(nextId);
          }
        } else {
          targets.push(nextId);
          queue.push(nextId);
        }
      }
    }
    return targets;
  }

  getValidMoveKnights(playerId) {
    if (this.mode !== 'ck') return [];
    return this.board.vertices
      .filter((v) => v.knight && v.knight.owner === playerId && v.knight.active && this.getValidKnightMoveTargets(playerId, v.id).length > 0)
      .map((v) => v.id);
  }

  moveKnight(playerId, fromVertexId, toVertexId) {
    this.assertTurn(playerId);
    if (this.mode !== 'ck' || this.phase !== 'main') throw new Error('今は騎士を移動できません');
    const targets = this.getValidKnightMoveTargets(playerId, fromVertexId);
    if (!targets.includes(toVertexId)) throw new Error('その場所には騎士を移動できません');
    const p = this.currentPlayer();
    const srcV = this.board.vertices[fromVertexId];
    const dstV = this.board.vertices[toVertexId];
    const movingK = srcV.knight;

    this._pushUndo(p.id, `騎士移動(Lv${movingK.level})`);
    let displacedMsg = '';
    if (dstV.knight && dstV.knight.owner !== playerId) {
      // 相手の弱い騎士を追い出す！
      const enemyK = dstV.knight;
      const enemyP = this.getPlayer(enemyK.owner);
      // 相手の街道沿いに逃げ先があれば自動退避、なければ盤面から除去
      const escapeVisited = new Set([toVertexId]);
      const eq = [toVertexId];
      let escapeSpot = null;
      while (eq.length > 0 && escapeSpot === null) {
        const cid = eq.shift();
        for (const eid of this.board.vertices[cid].edgeIds) {
          const e = this.board.edges[eid];
          if (e.owner !== enemyK.owner) continue;
          const nid = e.v1 === cid ? e.v2 : e.v1;
          if (escapeVisited.has(nid)) continue;
          escapeVisited.add(nid);
          const nv = this.board.vertices[nid];
          if (nv.owner === null && nv.knight === null) {
            escapeSpot = nid;
            break;
          } else if (nv.owner === enemyK.owner || (nv.knight && nv.knight.owner === enemyK.owner)) {
            eq.push(nid);
          }
        }
      }
      if (escapeSpot !== null) {
        this.board.vertices[escapeSpot].knight = enemyK;
        displacedMsg = `（${enemyP?.name || ''}のLv${enemyK.level}騎士を退避させた！）`;
      } else {
        if (enemyP) enemyP.knightsLeft[enemyK.level] = (enemyP.knightsLeft[enemyK.level] || 0) + 1;
        displacedMsg = `（${enemyP?.name || ''}のLv${enemyK.level}騎士を撃破！）`;
      }
    }

    srcV.knight = null;
    movingK.active = false;
    dstV.knight = movingK;
    this.updateLongestRoad();
    this.addLog(`🏃 ${p.name} が活性騎士(Lv${movingK.level})を移動しました！${displacedMsg}`);
    this._recordProbHistory(p.name, `🏃 騎士移動(Lv${movingK.level})`, p.id);
  }

  chooseAqueductResource(playerId, resource) {
    if (this.mode !== 'ck' || this.phase !== 'ck_aqueduct') throw new Error('今は水道橋の選択フェーズではありません');
    if (!this.ck.pendingAqueduct.includes(playerId)) throw new Error('あなたは水道橋の対象ではありません');
    if (!RESOURCES.includes(resource)) throw new Error('無効な資源です');
    const p = this.getPlayer(playerId);
    const got = this.giveFromBank(p, resource, 1);
    this.ck.pendingAqueduct = this.ck.pendingAqueduct.filter((id) => id !== playerId);
    this.addLog(`💧 ${p.name} が水道橋（科学Lv3）で ${RESOURCE_META[resource].icon}${RESOURCE_META[resource].name} を${got}枚獲得！`);
    if (this.ck.pendingAqueduct.length === 0) {
      this.phase = 'main';
    }
  }

  knightChaseRobber(playerId, vertexId) {
    this.assertTurn(playerId);
    if (this.mode !== 'ck' || this.phase !== 'main') throw new Error('今は盗賊を追放できません');
    if (!this.getValidChaseRobberKnights(playerId).includes(vertexId)) throw new Error('盗賊に隣接する活性騎士を選んでください');
    const p = this.currentPlayer();
    this.board.vertices[vertexId].knight.active = false;
    this._clearUndo();
    this.postRobberPhase = 'main';
    this.phase = 'robber_move';
    this.addLog(`⚔️ ${p.name} が活性騎士で盗賊を追放！移動先を選んでください。`);
  }

  buildCityWall(playerId, vertexId) {
    this.assertTurn(playerId);
    if (this.mode !== 'ck' || this.phase !== 'main') throw new Error('今は城壁を建設できません');
    if (!this.getValidCityWalls(playerId).includes(vertexId)) throw new Error('城壁を建てられる都市を選んでください');
    const p = this.currentPlayer();
    this._pushUndo(p.id, '城壁建設');
    this.payToBank(p, CK_COSTS.cityWall);
    this.board.vertices[vertexId].cityWall = true;
    p.cityWalls += 1;
    this.addLog(`🧱 ${p.name} が都市に城壁を建設！（手札上限 ${7 + p.cityWalls * 2}枚）`);
    this._recordProbHistory(p.name, '🧱 城壁建設', p.id);
  }

  upgradeCityTrack(playerId, track, discount = 0) {
    this.assertTurn(playerId);
    if (this.mode !== 'ck' || this.phase !== 'main') throw new Error('騎士カタンのメインフェーズのみ開発できます');
    const meta = CK_TRACKS[track];
    if (!meta) throw new Error('無効な開発分野です');
    const p = this.currentPlayer();
    const hasCity = this.board.vertices.some((v) => v.owner === playerId && v.building === 'city');
    if (!hasCity) throw new Error('都市を1つ以上所有していないと都市開発できません');
    const curLv = p.cityTracks[track] || 0;
    if (curLv >= 5) throw new Error('すでに最大レベル(Lv5)です');
    const disc = discount === true ? curLv + 1 : Math.max(0, Number(discount) || 0);
    const need = Math.max(0, (curLv + 1) - disc);
    const comm = meta.commodity;
    if (need > 0) {
      if ((p.commodities[comm] || 0) < need) throw new Error(`${COMMODITY_META[comm].name}が ${need} 枚必要です`);
    }
    // クレーン（進歩カード経由）でなければ取り消し可能（メトロポリス化も含めてUndo可！）
    if (disc === 0) {
      this._pushUndo(p.id, `${meta.name}開発(Lv${curLv + 1})`);
    } else {
      this._clearUndo();
    }
    if (need > 0) {
      p.commodities[comm] -= need;
      this.bank[comm] = (this.bank[comm] || 0) + need;
    }
    p.cityTracks[track] = curLv + 1;
    const newLv = p.cityTracks[track];
    this.addLog(`${meta.icon} ${p.name} が【${meta.name}】を Lv${newLv} に開発！`);

    // メトロポリス判定（Lv4に最初到達、または既存保持者をLv5で上回った場合）
    const curMetro = this.ck.metropolis[track];
    if (newLv >= 4 && (!curMetro || (curMetro.ownerId !== playerId && newLv > curMetro.level))) {
      const targetCity = this.board.vertices.find((v) => v.owner === playerId && v.building === 'city' && !v.metropolis);
      if (targetCity) {
        if (curMetro && this.board.vertices[curMetro.vertexId]) {
          this.board.vertices[curMetro.vertexId].metropolis = null;
        }
        targetCity.metropolis = track;
        this.ck.metropolis[track] = { ownerId: playerId, vertexId: targetCity.id, level: newLv };
        this.addLog(`👑 ${p.name} が【${meta.name}のメトロポリス】(+2 VP)を獲得！`);
        this._emitEvent('metropolis', '👑🏰', `${meta.name}メトロポリス！`, `${p.name} が大都市(+2 VP)を建設！`, 'gold');
      }
    } else if (curMetro && curMetro.ownerId === playerId) {
      curMetro.level = newLv;
    }

    this._recordProbHistory(p.name, `${meta.icon} ${meta.name}Lv${newLv}`, p.id);
    this.checkVictory();
  }

  // 外交官（Diplomat）で除去可能な「開いた端を持つ街道」一覧
  getOpenRoads() {
    if (this.mode !== 'ck') return [];
    const openIds = [];
    for (const e of this.board.edges) {
      if (!e.owner) continue;
      const owner = e.owner;
      const isEndOpen = (vid) => {
        const v = this.board.vertices[vid];
        if (v.owner === owner) return false;
        if (v.knight && v.knight.owner === owner) return false;
        const otherOwnRoad = v.edgeIds.some((oeid) => oeid !== e.id && this.board.edges[oeid].owner === owner);
        return !otherOwnRoad;
      };
      if (isEndOpen(e.v1) || isEndOpen(e.v2)) {
        openIds.push(e.id);
      }
    }
    return openIds;
  }

  // 脱走兵で除去した後に自分の騎士を無料配置できる頂点一覧
  getValidFreeKnightSpots(playerId) {
    if (this.mode !== 'ck') return [];
    const spots = [];
    for (const v of this.board.vertices) {
      if (v.owner !== null || v.knight !== null) continue;
      if (v.edgeIds.some((eid) => this.board.edges[eid].owner === playerId)) {
        spots.push(v.id);
      }
    }
    return spots;
  }

  placeFreeKnight(playerId, vertexId) {
    this.assertTurn(playerId);
    if (this.mode !== 'ck' || this.phase !== 'ck_place_knight') throw new Error('今は無料騎士の配置フェーズではありません');
    const spots = this.getValidFreeKnightSpots(playerId);
    if (!spots.includes(vertexId)) throw new Error('自分の街道に隣接する空き頂点を選んでください');
    const p = this.currentPlayer();
    let lv = this.ck.freeKnightLevel || 1;
    while (lv > 1 && (p.knightsLeft[lv] || 0) <= 0) lv -= 1;
    if ((p.knightsLeft[lv] || 0) <= 0) {
      this.ck.freeKnightLevel = 0;
      this.phase = 'main';
      return;
    }
    p.knightsLeft[lv] -= 1;
    this.board.vertices[vertexId].knight = {
      owner: playerId,
      level: lv,
      active: false,
      placedTurn: this.turnNumber,
      promotedTurn: -1,
    };
    this.ck.freeKnightLevel = 0;
    this.phase = 'main';
    this.addLog(`🏳️ ${p.name} が脱走兵により Lv${lv} の騎士を無料配置しました！`);
  }

  playProgressCard(playerId, cardId, payload = {}) {
    this.assertTurn(playerId);
    if (this.mode !== 'ck') throw new Error('騎士カタンモード専用です');
    const p = this.currentPlayer();
    const idx = p.progressCards.findIndex((c) => c.id === cardId);
    if (idx < 0) throw new Error('その進歩カードを持っていません');
    const card = p.progressCards[idx];

    // 錬金術はサイコロを振る前（pre_roll）専用、その他は main フェーズ専用
    if (card.type === 'alchemist') {
      if (this.phase !== 'pre_roll') throw new Error('錬金術はサイコロを振る前（ロール前）にのみ使用できます');
      const d1 = Math.max(1, Math.min(6, Math.floor(Number(payload.d1) || 4)));
      const d2 = Math.max(1, Math.min(6, Math.floor(Number(payload.d2) || 4)));
      p.progressCards.splice(idx, 1);
      this._clearUndo();
      this.addLog(`⚗️ ${p.name} が【錬金術】を発動！サイコロを 赤${d1}＋黄${d2}（合計${d1 + d2}）に指定！`);
      this._emitEvent('progress', '⚗️', '錬金術 発動！', `${p.name} がサイコロの出目を ${d1 + d2} に固定！`, 'emerald');
      this.rollDice(playerId, { d1, d2 });
      return;
    }

    if (this.phase !== 'main') throw new Error('メインフェーズでのみ進歩カードを使用できます');

    const meta = card.meta;
    // 事前バリデーション（エラー時にカードを消費しないよう先に検証）
    if (card.type === 'merchant_fleet') {
      const chosen = this._tradableKeys().includes(payload.card) ? payload.card : RESOURCES[0];
      p.progressCards.splice(idx, 1);
      this._clearUndo();
      this.ck.merchantFleetCard = chosen;
      const cm = this._cardMeta(chosen);
      this.addLog(`⛵ ${p.name} が【商船団】を発動！このターン中 ${cm.icon}${cm.name} を銀行と 2:1 で交換可能！`);
      this._emitEvent('progress', '⛵', '商船団 発動！', `${p.name} はこのターン ${cm.icon}${cm.name} を 2:1 で交換可能！`, 'gold');
    } else if (card.type === 'resource_monopoly') {
      const r = RESOURCES.includes(payload.resource) ? payload.resource : RESOURCES[0];
      p.progressCards.splice(idx, 1);
      this._clearUndo();
      let got = 0;
      for (const op of this.players) {
        if (op.id === p.id) continue;
        const take = Math.min(2, op.resources[r] || 0);
        if (take > 0) { op.resources[r] -= take; p.resources[r] += take; got += take; }
      }
      this.addLog(`👑 ${p.name} が【資源独占】で ${RESOURCE_META[r].icon}${RESOURCE_META[r].name} を他全員から計 ${got}枚 奪取！`);
      this._emitEvent('progress', '👑', '資源独占 発動！', `${p.name} が ${RESOURCE_META[r].icon}${RESOURCE_META[r].name} を ${got}枚 奪取！`, 'purple');
    } else if (card.type === 'trade_monopoly') {
      const cm = COMMODITIES.includes(payload.commodity) ? payload.commodity : COMMODITIES[0];
      p.progressCards.splice(idx, 1);
      this._clearUndo();
      let got = 0;
      for (const op of this.players) {
        if (op.id === p.id) continue;
        const take = Math.min(1, op.commodities[cm] || 0);
        if (take > 0) { op.commodities[cm] -= take; p.commodities[cm] += take; got += take; }
      }
      this.addLog(`💰 ${p.name} が【交易独占】で ${COMMODITY_META[cm].icon}${COMMODITY_META[cm].name} を他全員から計 ${got}枚 奪取！`);
      this._emitEvent('progress', '💰', '交易独占 発動！', `${p.name} が ${COMMODITY_META[cm].icon}${COMMODITY_META[cm].name} を ${got}枚 奪取！`, 'purple');
    } else if (card.type === 'master_merchant') {
      const myVP = this.calcVP(p.id, false);
      const eligible = this.players.filter((op) => op.id !== p.id && this.calcVP(op.id, false) > myVP && this.getPlayerHandCount(op) > 0);
      if (eligible.length === 0) throw new Error('自分より勝利点が高く手札を持つ相手がいません');
      const target = eligible.find((op) => op.id === payload.targetId) || eligible[0];
      const requested = Array.isArray(payload.cards) ? payload.cards.slice(0, 2) : [];
      p.progressCards.splice(idx, 1);
      this._clearUndo();
      const takenIcons = [];
      for (const ck of requested) {
        if (this._tradableKeys().includes(ck) && this._getCardCount(target, ck) > 0) {
          this._addCard(target, ck, -1);
          this._addCard(p, ck, 1);
          takenIcons.push(this._cardMeta(ck).icon);
        }
      }
      while (takenIcons.length < 2 && this.getPlayerHandCount(target) > 0) {
        const avail = this._tradableKeys().find((k) => this._getCardCount(target, k) > 0);
        if (!avail) break;
        this._addCard(target, avail, -1);
        this._addCard(p, avail, 1);
        takenIcons.push(this._cardMeta(avail).icon);
      }
      this.addLog(`⚖️ ${p.name} が【豪商】を発動！${target.name} から ${takenIcons.join('')}（${takenIcons.length}枚）を奪取！`);
      this._emitEvent('progress', '⚖️', '豪商 発動！', `${p.name} が ${target.name} から ${takenIcons.length}枚 を選択奪取！`, 'gold');
    } else if (card.type === 'crane') {
      const hasCity = this.board.vertices.some((v) => v.owner === playerId && v.building === 'city');
      if (!hasCity) throw new Error('都市を所有していないためクレーンを使用できません');
      const tracks = ['trade', 'science', 'politics'].filter((tk) => {
        const lv = p.cityTracks[tk] || 0;
        if (lv >= 5) return false;
        const need = Math.max(0, lv); // クレーンで1枚軽減 (nextLv - 1 = lv)
        return (p.commodities[CK_TRACKS[tk].commodity] || 0) >= need;
      });
      const bestTk = tracks.includes(payload.track) ? payload.track : tracks[0];
      if (!bestTk) throw new Error('クレーン（コスト-1枚）で開発できる分野がありません');
      p.progressCards.splice(idx, 1);
      this._clearUndo();
      this.upgradeCityTrack(playerId, bestTk, 1);
      this.addLog(`🏗️ ${p.name} が【クレーン】でコスト1枚軽減して都市開発！`);
    } else if (card.type === 'road_network') {
      const avail = Math.min(2, p.roadsLeft);
      if (avail <= 0 || this.getValidRoads(playerId).length === 0) throw new Error('建設できる街道がありません');
      p.progressCards.splice(idx, 1);
      this._clearUndo();
      this.freeRoadsToPlace = avail;
      this.postRobberPhase = 'main';
      this.phase = 'road_building';
      this.addLog(`🛤️ ${p.name} が【道路網】を発動！（無料街道 ${avail}本）`);
      this._emitEvent('progress', '🛤️', '道路網 発動！', `${p.name} が無料街道 ${avail}本を獲得！`, 'emerald');
    } else if (card.type === 'inventor') {
      const swappable = this.board.hexes.filter((h) => h.number && ![2, 6, 8, 12].includes(h.number));
      const h1 = swappable.find((h) => h.id === Number(payload.hex1)) || swappable[0];
      const h2 = swappable.find((h) => h.id === Number(payload.hex2) && h.id !== h1?.id) || swappable.find((h) => h.id !== h1?.id);
      if (!h1 || !h2) throw new Error('入れ替え可能な数字チップが2つありません');
      p.progressCards.splice(idx, 1);
      this._clearUndo();
      const tmp = h1.number;
      h1.number = h2.number;
      h2.number = tmp;
      this.addLog(`💡 ${p.name} が【発明家】を発動！数字チップ【${h2.number}】と【${h1.number}】を入れ替えました！`);
      this._emitEvent('progress', '💡', '発明家 発動！', `${p.name} が数字チップ ${h2.number} ⇄ ${h1.number} を交換！`, 'emerald');
    } else if (card.type === 'irrigation' || card.type === 'mining') {
      const targetTerrain = card.type === 'irrigation' ? 'wheat' : 'ore';
      let hexCount = 0;
      for (const h of this.board.hexes) {
        if (h.terrain !== targetTerrain) continue;
        if (h.vertexIds.some((vid) => this.board.vertices[vid].owner === playerId)) hexCount += 1;
      }
      if (hexCount === 0) throw new Error(`${RESOURCE_META[targetTerrain].name}ヘクスに隣接する自分の建物がありません`);
      p.progressCards.splice(idx, 1);
      this._clearUndo();
      const got = this.giveFromBank(p, targetTerrain, hexCount * 2);
      this.addLog(`${meta.icon} ${p.name} が【${meta.name}】を発動！${RESOURCE_META[targetTerrain].icon}×${got} を獲得！`);
      this._emitEvent('progress', meta.icon, `${meta.name} 発動！`, `${p.name} が ${RESOURCE_META[targetTerrain].icon}×${got} を獲得！`, 'emerald');
    } else if (card.type === 'bishop') {
      p.progressCards.splice(idx, 1);
      this._clearUndo();
      this.ck.bishopActive = true;
      this.postRobberPhase = 'main';
      this.phase = 'robber_move';
      this.addLog(`⛪ ${p.name} が【司教】を発動！盗賊を移動すると隣接する他プレイヤー全員から1枚ずつ奪えます。`);
    } else if (card.type === 'diplomat') {
      const openRoads = this.getOpenRoads();
      if (openRoads.length === 0) throw new Error('除去できる端の街道がありません');
      const eid = openRoads.includes(Number(payload.edgeId)) ? Number(payload.edgeId) : openRoads[0];
      const edge = this.board.edges[eid];
      const roadOwner = this.getPlayer(edge.owner);
      p.progressCards.splice(idx, 1);
      this._clearUndo();
      edge.owner = null;
      if (roadOwner) roadOwner.roadsLeft += 1;
      this.updateLongestRoad();
      if (roadOwner && roadOwner.id === p.id && this.getValidRoads(p.id).length > 0) {
        this.freeRoadsToPlace = 1;
        this.postRobberPhase = 'main';
        this.phase = 'road_building';
        this.addLog(`🤝 ${p.name} が【外交官】で自分の街道を回収！好きな場所に無料で1本置き直せます。`);
        this._emitEvent('progress', '🤝', '外交官 発動！', `${p.name} が自分の街道を付け替え！`, 'blue');
      } else {
        this.addLog(`🤝 ${p.name} が【外交官】で ${roadOwner?.name || ''} の端の街道を1本除去しました！`);
        this._emitEvent('progress', '🤝', '外交官 発動！', `${p.name} が ${roadOwner?.name || ''} の街道を除去！`, 'blue');
      }
    } else if (card.type === 'spy') {
      const others = this.players.filter((op) => op.id !== p.id && op.progressCards.length > 0);
      if (others.length === 0) throw new Error('進歩カードを持っている相手がいません');
      const target = others.find((op) => op.id === payload.targetId) || others[0];
      const cIdx = payload.targetCardId !== undefined
        ? target.progressCards.findIndex((c) => c.id === Number(payload.targetCardId))
        : 0;
      const stolen = target.progressCards.splice(cIdx >= 0 ? cIdx : 0, 1)[0];
      p.progressCards.splice(idx, 1);
      this._clearUndo();
      if (stolen) {
        p.progressCards.push(stolen);
        this.addLog(`🕵️ ${p.name} が【スパイ】で ${target.name} から進歩カードを1枚奪取！`);
        this._emitEvent('progress', '🕵️', 'スパイ 発動！', `${p.name} が ${target.name} の進歩カードを奪った！`, 'blue');
      }
    } else if (card.type === 'deserter') {
      const enemyKnights = this.board.vertices.filter((v) => v.knight && v.knight.owner !== p.id);
      if (enemyKnights.length === 0) throw new Error('盤面に他プレイヤーの騎士がいません');
      const targetV = enemyKnights.find((v) => v.id === Number(payload.vertexId)) || enemyKnights[0];
      const op = this.getPlayer(targetV.knight.owner);
      const kLv = targetV.knight.level;
      p.progressCards.splice(idx, 1);
      this._clearUndo();
      if (op) op.knightsLeft[kLv] = (op.knightsLeft[kLv] || 0) + 1;
      targetV.knight = null;
      this.addLog(`🏳️ ${p.name} が【脱走兵】で ${op?.name || ''} の Lv${kLv} 騎士を脱走させた！`);
      this._emitEvent('progress', '🏳️', '脱走兵 発動！', `${op?.name || ''} の Lv${kLv} 騎士が脱走！`, 'red');

      // 自分の無料配置先＆騎士コマがあれば無料配置フェーズへ
      const spots = this.getValidFreeKnightSpots(p.id);
      let availLv = kLv;
      while (availLv > 1 && (p.knightsLeft[availLv] || 0) <= 0) availLv -= 1;
      if (spots.length > 0 && (p.knightsLeft[availLv] || 0) > 0) {
        this.ck.freeKnightLevel = availLv;
        this.phase = 'ck_place_knight';
        this.addLog(`⚔️ ${p.name} は脱走兵で得た Lv${availLv} 騎士を盤面に無料配置してください。`);
      }
    } else if (card.type === 'warlord') {
      const inactive = this.board.vertices.filter((v) => v.knight && v.knight.owner === p.id && !v.knight.active);
      if (inactive.length === 0) throw new Error('活性化できる非活性の騎士がいません');
      p.progressCards.splice(idx, 1);
      this._clearUndo();
      for (const v of inactive) v.knight.active = true;
      this.addLog(`⚔️ ${p.name} が【軍神】を発動！自分の騎士 ${inactive.length}体 すべてを無料活性化！`);
      this._emitEvent('progress', '⚔️', '軍神 発動！', `${p.name} の騎士 ${inactive.length}体 が一斉活性化！`, 'blue');
    }
    this.checkVictory();
  }

  // ---------------------------------------------------------------------------
  // プレイヤーごとの公開ステート生成（他人の手札・秘密VPは隠す）
  // ---------------------------------------------------------------------------
  getPublicState(viewerId) {
    const cur = this.currentPlayer();
    const isViewerTurn = cur && cur.id === viewerId;
    const isFinished = this.phase === 'finished';

    let validActions = {
      setupSettlements: [],
      setupRoads: [],
      roads: [],
      settlements: [],
      cities: [],
      robberHexes: [],
      knights: [],
      activateKnights: [],
      promoteKnights: [],
      chaseRobberKnights: [],
      moveKnights: [],
      knightMoveMap: {},
      cityWalls: [],
      freeKnightSpots: [],
      openRoads: [],
    };

    if (isViewerTurn && !isFinished) {
      if (this.phase === 'setup_settlement') {
        validActions.setupSettlements = this.getValidSetupSettlements();
      } else if (this.phase === 'setup_road') {
        validActions.setupRoads = this.getValidSetupRoads(this.lastSetupSettlementId);
      } else if (this.phase === 'road_building') {
        validActions.roads = this.getValidRoads(viewerId);
      } else if (this.phase === 'ck_place_knight') {
        validActions.freeKnightSpots = this.getValidFreeKnightSpots(viewerId);
      } else if (this.phase === 'robber_move') {
        validActions.robberHexes = this.board.hexes
          .filter((h) => h.id !== this.board.robberHexId)
          .map((h) => h.id);
      } else if (this.phase === 'main') {
        if (hasResources(cur.resources, BUILD_COSTS.road)) {
          validActions.roads = this.getValidRoads(viewerId);
        }
        if (hasResources(cur.resources, BUILD_COSTS.settlement)) {
          validActions.settlements = this.getValidSettlements(viewerId);
        }
        if (hasResources(cur.resources, BUILD_COSTS.city)) {
          validActions.cities = this.getValidCities(viewerId);
        }
        if (this.mode === 'ck') {
          validActions.knights = this.getValidKnightSpots(viewerId);
          validActions.activateKnights = this.getValidActivateKnights(viewerId);
          validActions.promoteKnights = this.getValidPromoteKnights(viewerId);
          validActions.chaseRobberKnights = this.getValidChaseRobberKnights(viewerId);
          validActions.moveKnights = this.getValidMoveKnights(viewerId);
          for (const mkId of validActions.moveKnights) {
            validActions.knightMoveMap[mkId] = this.getValidKnightMoveTargets(viewerId, mkId);
          }
          validActions.cityWalls = this.getValidCityWalls(viewerId);
          validActions.openRoads = this.getOpenRoads();
        }
      }
    }

    const totalCitiesOnBoard = this.board.vertices.filter((v) => v.owner && v.building === 'city').length;
    const totalActiveKnightsOnBoard = this.players.reduce((s, pl) => s + this._getActiveKnightStrength(pl.id), 0);

    return {
      mode: this.mode,
      winningVP: this.winningVP,
      ck: this.mode === 'ck' ? {
        barbarianPos: this.ck.barbarianPos,
        barbarianMax: this.ck.barbarianMax,
        barbarianFirstAttackDone: this.ck.barbarianFirstAttackDone,
        lastEventDie: this.ck.lastEventDie,
        merchantFleetCard: this.ck.merchantFleetCard,
        bishopActive: this.ck.bishopActive,
        freeKnightLevel: this.ck.freeKnightLevel,
        pendingAqueduct: this.ck.pendingAqueduct || [],
        metropolis: this.ck.metropolis,
        totalCities: totalCitiesOnBoard,
        totalActiveKnights: totalActiveKnightsOnBoard,
      } : null,
      board: this.board,
      bank: this.bank,
      devDeckCount: this.devDeck.length,
      turnNumber: this.turnNumber,
      phase: this.phase,
      orderRolls: this.orderRolls,
      orderRollCandidates: this.orderRollCandidates,
      orderRollRound: this.orderRollRound,
      currentPlayerId: cur.id,
      currentPlayerName: cur.name,
      lastDice: this.lastDice,
      lastEvent: this.lastEvent,
      devCardPlayedThisTurn: this.devCardPlayedThisTurn,
      freeRoadsToPlace: this.freeRoadsToPlace,
      pendingDiscards: this.pendingDiscards,
      stealTargets: isViewerTurn ? this.stealTargets : [],
      longestRoadHolder: this.longestRoadHolder,
      largestArmyHolder: this.largestArmyHolder,
      activeTrade: this.activeTrade,
      winnerId: this.winnerId,
      showWinProbInGame: this.showWinProbInGame,
      showLuckInGame: this.showLuckInGame,
      allowAiAssist: this.allowAiAssist,
      allowActionEval: this.allowActionEval,
      lastMyActionEval: (this.lastPlayerActionEval && this.lastPlayerActionEval[viewerId]) || null,
      canUndo: isViewerTurn && this._isUndoablePhase() && this.undoStack.length > 0 && this.undoStack[this.undoStack.length - 1].playerId === viewerId,
      lastUndoLabel: this.undoStack.length > 0 ? this.undoStack[this.undoStack.length - 1].label : null,
      validActions,
      myTradeRatios: this.getPlayer(viewerId) ? this.getTradeRatios(viewerId) : null,
      // 運カウンター用データ（勝利期待値差分 WPA + サイコロ出目分布 + 名場面 + 勝率推移）
      luckStats: {
        totalRolls: this.totalRolls,
        diceCounts: this.diceCounts,
        rollHistory: this.rollHistory.slice(-20),
        turningPoints: [...this.turningPoints]
          .sort((a, b) => Math.abs(b.deltaPct) - Math.abs(a.deltaPct))
          .slice(0, 8),
        winProbHistory: (isFinished || this.showWinProbInGame) ? this.winProbHistory : [],
      },
      reviewMoments: (isFinished || this.showWinProbInGame) ? this.reviewMoments : [],
      learnedValueWeights: VALUE_WEIGHTS,
      liveAssist: (
        (this.phase === 'discard' && this.pendingDiscards[viewerId] > 0) ||
        (isViewerTurn && ['pre_roll', 'main', 'setup_settlement', 'setup_road', 'road_building', 'robber_move', 'robber_steal'].includes(this.phase))
      )
        ? computeLiveAssist(this, viewerId, VALUE_WEIGHTS)
        : null,
      players: (() => {
        // 試合中は observerId = viewerId（相手の秘密発展カードを見ない不完全情報で勝率算出）
        const winProbs = (isFinished || this.showWinProbInGame)
          ? predictWinProbs(this, VALUE_WEIGHTS, isFinished ? null : viewerId)
          : null;
        return this.players.map((p) => {
          const isSelf = p.id === viewerId;
          const publicVP = this.calcVP(p.id, isFinished);
          const selfVP = isSelf || isFinished ? this.calcVP(p.id, true) : publicVP;
          return {
            id: p.id,
            name: p.name,
            isBot: p.isBot,
            seatIndex: p.seatIndex,
            color: p.color,
            resourceCount: this.getPlayerHandCount(p),
            handLimit: this.mode === 'ck' ? 7 + (p.cityWalls || 0) * 2 : 7,
            resources: p.resources, // 全員の所持資源を公開表示
            commodities: this.mode === 'ck' ? p.commodities : null,
            cityTracks: this.mode === 'ck' ? p.cityTracks : null,
            cityWalls: this.mode === 'ck' ? p.cityWalls : 0,
            defenderVP: this.mode === 'ck' ? p.defenderVP : 0,
            progressVP: this.mode === 'ck' ? p.progressVP : 0,
            activeKnightStrength: this.mode === 'ck' ? this._getActiveKnightStrength(p.id) : 0,
            progressCardCount: this.mode === 'ck' ? p.progressCards.length : 0,
            progressCardsByTrack: this.mode === 'ck' ? {
              trade: p.progressCards.filter((c) => c.track === 'trade').length,
              science: p.progressCards.filter((c) => c.track === 'science').length,
              politics: p.progressCards.filter((c) => c.track === 'politics').length,
            } : null,
            progressCards: this.mode === 'ck' && (
              isSelf || isFinished || (isViewerTurn && this.phase === 'main' && cur.progressCards.some((c) => c.type === 'spy'))
            ) ? p.progressCards : null,
            devCardCount: p.devCards.filter((c) => !c.played).length,
            devCards: isSelf || isFinished
              ? p.devCards.map((c) => ({
                  ...c,
                  meta: DEV_CARD_META[c.type],
                  canPlay: !c.played && c.type !== 'vp' && c.boughtTurn < this.turnNumber && !this.devCardPlayedThisTurn,
                }))
              : null,
            knightsPlayed: p.knightsPlayed,
            longestRoadLength: p.longestRoadLength,
            roadsLeft: p.roadsLeft,
            settlementsLeft: p.settlementsLeft,
            citiesLeft: p.citiesLeft,
            publicVP,
            totalVP: selfVP,
            vpBreakdown: this.getVPBreakdown(p.id, isSelf || isFinished),
            winProbPct: winProbs ? Math.round((winProbs[p.id] || 0) * 1000) / 10 : null,
            hasLongestRoad: this.longestRoadHolder === p.id,
            hasLargestArmy: this.largestArmyHolder === p.id,
            luck: p.luck,
            aiStats: (() => {
              const st = p.aiStats || { decisions: 0, bestMatches: 0, totalRegret: 0 };
              const avgRegret = st.decisions > 0 ? Math.round((st.totalRegret / st.decisions) * 10) / 10 : 0;
              const matchRate = st.decisions > 0 ? Math.round((st.bestMatches / st.decisions) * 100) : 100;
              const score = Math.max(0, Math.min(100, Math.round(100 - avgRegret * 12)));
              return { ...st, avgRegret, matchRate, score };
            })(),
          };
        });
      })(),
      logs: this.logs.slice(-60),
    };
  }
}

module.exports = { CatanGame, totalCards, hasResources, emptyHand, setValueWeights };

  });
  __define('bot', function(require, module, exports) {
// 強化版カタンCPUボット（1,000試合自己対戦で学習した戦略重みを使用）


const { RESOURCES, COMMODITIES, DICE_PIPS, BUILD_COSTS } = require('./constants');
const { totalCards, hasResources } = require('./engine');
const { DEFAULT_VALUE_WEIGHTS, predictWinProbs, setGlobalCkModel } = require('./value_model');



const DEFAULT_WEIGHTS = {
  pipWeight: 1.0,
  diversityWeight: 1.8,
  wheatOreWeight: 1.55,
  woodBrickWeight: 1.05,
  harborWeight: 1.2,
  cityBonus: 13.0,
  settlementBonus: 10.5,
  devCardBonus: 6.5,
  roadBonus: 4.5,
  bankTradeThreshold: 5,
  keepWheatOreOnDiscard: 1.8,
  // 騎士カタン（Cities & Knights）専用戦略パラメータ
  ckSciencePriority: 1.4,
  ckTradePriority: 1.15,
  ckPoliticsPriority: 1.0,
  ckBarbarianAlertPos: 3,
  ckKnightDefenseTarget: 2,
  ckWallHandThreshold: 6,
  ckPromoteTarget: 3,
};

function loadLearnedData() {
  try {
    if (fs.existsSync(WEIGHTS_PATH)) {
      const data = JSON.parse(fs.readFileSync(WEIGHTS_PATH, 'utf8'));
      if (data && data.bestWeights) {
        if (data.ckValueWeights || data.ckMlpWeights) {
          setGlobalCkModel(data.ckValueWeights || null, data.ckMlpWeights || null);
        }
        return {
          weights: { ...DEFAULT_WEIGHTS, ...data.bestWeights },
          ckWeights: { ...DEFAULT_WEIGHTS, ...data.bestWeights, ...(data.ckWeights || {}) },
          valueWeights: { ...DEFAULT_VALUE_WEIGHTS, ...(data.valueWeights || {}) },
          insights: data.insights || null,
        };
      }
    }
  } catch {
    // fallback
  }
  return { weights: { ...DEFAULT_WEIGHTS }, ckWeights: { ...DEFAULT_WEIGHTS }, valueWeights: { ...DEFAULT_VALUE_WEIGHTS }, insights: null };
}

let LEARNED = loadLearnedData();

function reloadWeights() {
  LEARNED = loadLearnedData();
  return LEARNED.weights;
}

function getLearnedInsights() {
  return LEARNED.insights;
}

function vertexScore(game, vid, weights = LEARNED.weights, playerId = null) {
  const v = game.board.vertices[vid];
  let score = 0;
  const terrains = new Set();
  const ownedTerrains = new Set();

  if (playerId) {
    for (const ov of game.board.vertices) {
      if (ov.owner !== playerId) continue;
      for (const hid of ov.hexIds) {
        const h = game.board.hexes[hid];
        if (h.terrain !== 'desert') ownedTerrains.add(h.terrain);
      }
    }
  }

  for (const hid of v.hexIds) {
    const h = game.board.hexes[hid];
    if (h.terrain !== 'desert' && h.number) {
      const pips = DICE_PIPS[h.number] || 0;
      let resMult = 1.0;
      if (h.terrain === 'wheat' || h.terrain === 'ore') resMult = weights.wheatOreWeight;
      else if (h.terrain === 'wood' || h.terrain === 'brick') resMult = weights.woodBrickWeight;
      score += pips * weights.pipWeight * resMult;
      terrains.add(h.terrain);
      if (playerId && !ownedTerrains.has(h.terrain)) {
        score += weights.diversityWeight * 0.9;
      }
    }
  }
  score += terrains.size * weights.diversityWeight;
  if (v.harbor) score += weights.harborWeight;
  return score;
}

// 辺の戦略評価：次の開拓地候補に近づく辺・最長交易路を伸ばす辺を高評価
function edgeScore(game, eid, weights, playerId) {
  const e = game.board.edges[eid];
  let best = 0;
  for (const vid of [e.v1, e.v2]) {
    if (game.isDistanceRuleOk(vid)) {
      best = Math.max(best, vertexScore(game, vid, weights, playerId) + 4);
    } else {
      // 2ホップ先に良い開拓地候補があるか
      for (const adj of game.board.vertices[vid].adjVertices) {
        if (game.isDistanceRuleOk(adj)) {
          best = Math.max(best, vertexScore(game, adj, weights, playerId) * 0.65);
        }
      }
    }
  }
  return best;
}

// 銀行/港トレードで即座に目標建設（都市→開拓地→発展カード）を達成できるかチェック
function tryGoalBankTrade(game, cur, w) {
  const ratios = game.getTradeRatios(cur.id);
  const targets = [];
  if (game.getValidCities(cur.id).length > 0) targets.push(BUILD_COSTS.city);
  if (game.getValidSettlements(cur.id).length > 0) targets.push(BUILD_COSTS.settlement);
  if (game.devDeck.length > 0) targets.push(BUILD_COSTS.devCard);

  for (const cost of targets) {
    const missing = RESOURCES.filter((r) => cur.resources[r] < (cost[r] || 0));
    if (missing.length === 1) {
      const want = missing[0];
      if (game.bank[want] <= 0) continue;
      // 目標コストに余っている資源で交換できるものを探す
      for (const give of RESOURCES) {
        if (give === want) continue;
        const surplus = cur.resources[give] - (cost[give] || 0);
        if (surplus >= ratios[give]) {
          game.bankTrade(cur.id, give, want);
          return true;
        }
      }
    }
  }

  // 7バースト回避のための余剰トレード
  if (totalCards(cur.resources) >= w.bankTradeThreshold) {
    for (const give of RESOURCES) {
      if (cur.resources[give] >= ratios[give] + 1) {
        const want = [...RESOURCES]
          .filter((r) => r !== give && game.bank[r] > 0)
          .sort((a, b) => {
            const pa = (a === 'wheat' || a === 'ore') ? -1 : 0;
            const pb = (b === 'wheat' || b === 'ore') ? -1 : 0;
            return (cur.resources[a] + pa) - (cur.resources[b] + pb);
          })[0];
        if (want) {
          game.bankTrade(cur.id, give, want);
          return true;
        }
      }
    }
  }
  return false;
}

// 1手先読みによる Win-Win 交易評価：学習済み勝率モデル V(s) を使って互いの勝率変化を算出
function countImmediateBuilds(game, player) {
  let score = 0;
  if (game.getValidCities(player.id).length > 0 && hasResources(player.resources, BUILD_COSTS.city)) score += 3;
  if (game.getValidSettlements(player.id).length > 0 && hasResources(player.resources, BUILD_COSTS.settlement)) score += 2.5;
  if (game.devDeck.length > 0 && hasResources(player.resources, BUILD_COSTS.devCard)) score += 1.2;
  if (game.getValidRoads(player.id).length > 0 && hasResources(player.resources, BUILD_COSTS.road)) score += 0.6;
  return score;
}

function evaluateWinWinTrade(game, proposer, partner, give, want, observerId = null) {
  const vw = LEARNED.valueWeights || DEFAULT_VALUE_WEIGHTS;
  // observerId（判断するボット自身）から見える情報のみで勝率を算出（敵の秘密発展カードは見ない！）
  const beforeProbs = predictWinProbs(game, vw, observerId);
  const propBuildBefore = countImmediateBuilds(game, proposer);
  const partBuildBefore = countImmediateBuilds(game, partner);

  // 仮に交換を適用して勝率と即時建設可能度を評価（finally で必ず復元）
  for (const r of RESOURCES) {
    const g = give[r] || 0;
    const w = want[r] || 0;
    proposer.resources[r] = proposer.resources[r] - g + w;
    partner.resources[r] = partner.resources[r] + g - w;
  }

  let afterProbs;
  let propBuildAfter;
  let partBuildAfter;
  try {
    afterProbs = predictWinProbs(game, vw, observerId);
    propBuildAfter = countImmediateBuilds(game, proposer);
    partBuildAfter = countImmediateBuilds(game, partner);
  } finally {
    for (const r of RESOURCES) {
      const g = give[r] || 0;
      const w = want[r] || 0;
      proposer.resources[r] = proposer.resources[r] + g - w;
      partner.resources[r] = partner.resources[r] - g + w;
    }
  }

  // 勝率変化（確率差分）＋ 即時建設が解放される実益ボーナス
  const proposerDelta = (afterProbs[proposer.id] - beforeProbs[proposer.id]) + Math.max(0, propBuildAfter - propBuildBefore) * 0.012;
  const partnerDelta = (afterProbs[partner.id] - beforeProbs[partner.id]) + Math.max(0, partBuildAfter - partBuildBefore) * 0.012;

  return {
    proposerDelta,
    partnerDelta,
    proposerAfterProb: afterProbs[proposer.id],
    partnerAfterProb: afterProbs[partner.id],
    isWinWin:
      partnerDelta > 0.002 &&
      proposerDelta > 0.001 &&
      afterProbs[proposer.id] < 0.65 &&
      proposerDelta <= partnerDelta + 0.055,
  };
}

function stepBot(game, weightsByPlayerId = null) {
  if (game.phase === 'finished') return false;

  // 1. 7バースト破棄（小麦・鉄鉱石を優先的に温存）
  if (game.phase === 'ck_aqueduct') {
    for (const pid of [...(game.ck?.pendingAqueduct || [])]) {
      const p = game.getPlayer(pid);
      if (p && p.isBot) {
        const leastRes = [...RESOURCES].sort((a, b) => p.resources[a] - p.resources[b])[0];
        game.chooseAqueductResource(pid, leastRes);
        return true;
      }
    }
    return false;
  }

  if (game.phase === 'discard') {
    for (const [pid, need] of Object.entries(game.pendingDiscards)) {
      const p = game.getPlayer(pid);
      if (p && p.isBot) {
        const w = (weightsByPlayerId && weightsByPlayerId[pid]) || LEARNED.weights;
        const discards = { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0, cloth: 0, paper: 0, coin: 0 };
        let left = need;
        while (left > 0) {
          const sorted = [...RESOURCES]
            .filter((r) => p.resources[r] - discards[r] > 0)
            .sort((a, b) => {
              const remA = p.resources[a] - discards[a];
              const remB = p.resources[b] - discards[b];
              const valA = (a === 'wheat' || a === 'ore') ? w.keepWheatOreOnDiscard : 1.0;
              const valB = (b === 'wheat' || b === 'ore') ? w.keepWheatOreOnDiscard : 1.0;
              return (remB / valB) - (remA / valA);
            });
          if (sorted.length > 0) {
            discards[sorted[0]] += 1;
          } else {
            const commAvail = COMMODITIES.filter((cm) => (p.commodities?.[cm] || 0) - discards[cm] > 0);
            if (commAvail.length === 0) break;
            discards[commAvail[0]] += 1;
          }
          left -= 1;
        }
        game.discardResources(pid, discards);
        return true;
      }
    }
    return false;
  }

  // 2. 進行中の交渉にBotがpendingなら Win-Win (V(s)勝率上昇) で判定し、提案者がBotなら確定
  if (game.activeTrade) {
    const proposer = game.getPlayer(game.activeTrade.fromId);
    for (const [pid, status] of Object.entries(game.activeTrade.responses)) {
      const p = game.getPlayer(pid);
      if (p && p.isBot && status === 'pending') {
        const canAccept = game._hasAllCards(p, game.activeTrade.want);
        const proposerVP = game.calcVP(game.activeTrade.fromId, false);
        let accept = false;
        if (canAccept && proposer && proposerVP < 9) {
          const ev = evaluateWinWinTrade(game, proposer, p, game.activeTrade.give, game.activeTrade.want, p.id);
          accept = ev.isWinWin;
        }
        game.respondTrade(pid, accept);
        return true;
      }
    }
    if (proposer && proposer.isBot) {
      // 人間を含む全対象プレイヤーが承諾/断るを押し終わるまで必ず待つ！
      const anyPending = Object.values(game.activeTrade.responses).some((s) => s === 'pending');
      if (anyPending) {
        return false; // 人間の応答待ち
      }
      const acceptedPids = Object.keys(game.activeTrade.responses).filter((id) => game.activeTrade.responses[id] === 'accepted');
      if (acceptedPids.length > 0) {
        // 複数人（人間＋他AI等）が承諾した場合、提案AIにとって最も勝率が高くなる相手を選んで確定！
        let bestPid = acceptedPids[0];
        let bestProb = -1;
        for (const aid of acceptedPids) {
          const cand = game.getPlayer(aid);
          if (!cand || !game._hasAllCards(cand, game.activeTrade.want)) continue;
          const ev = evaluateWinWinTrade(game, proposer, cand, game.activeTrade.give, game.activeTrade.want, proposer.id);
          if (ev.proposerAfterProb > bestProb) {
            bestProb = ev.proposerAfterProb;
            bestPid = aid;
          }
        }
        game.confirmTrade(proposer.id, bestPid);
        return true;
      }
      game.cancelTrade(proposer.id);
      return true;
    }
  }

  const cur = game.currentPlayer();
  if (!cur || !cur.isBot) return false;
  const defaultW = game.mode === 'ck' ? LEARNED.ckWeights : LEARNED.weights;
  const w = (weightsByPlayerId && weightsByPlayerId[cur.id]) || defaultW;

  // 2.5 先手決めサイコロ
  if (game.phase === 'order_roll') {
    game.rollForOrder(cur.id);
    return true;
  }

  // 3. 初期配置
  if (game.phase === 'setup_settlement') {
    const valid = game.getValidSetupSettlements();
    valid.sort((a, b) => vertexScore(game, b, w, cur.id) - vertexScore(game, a, w, cur.id));
    game.placeSetupSettlement(cur.id, valid[0]);
    return true;
  }
  if (game.phase === 'setup_road') {
    const valid = game.getValidSetupRoads(game.lastSetupSettlementId);
    valid.sort((a, b) => edgeScore(game, b, w, cur.id) - edgeScore(game, a, w, cur.id));
    game.placeSetupRoad(cur.id, valid[0]);
    return true;
  }

  // 3.5 脱走兵による無料騎士配置フェーズ
  if (game.phase === 'ck_place_knight') {
    const spots = game.getValidFreeKnightSpots(cur.id);
    if (spots.length > 0) {
      game.placeFreeKnight(cur.id, spots[0]);
      return true;
    }
    game.phase = 'main';
    return true;
  }

  // 4. サイコロ前（騎士でブロック解除または最大騎士力狙い、騎士カタンの錬金術も発動可）
  if (game.phase === 'pre_roll') {
    if (game.mode === 'ck' && cur.progressCards) {
      const alch = cur.progressCards.find((c) => c.type === 'alchemist');
      if (alch) {
        game.playProgressCard(cur.id, alch.id, { d1: 4, d2: 4 });
        return true;
      }
    }
    const robberHex = game.board.hexes[game.board.robberHexId];
    const isBlockingMe = robberHex.vertexIds.some((vid) => game.board.vertices[vid].owner === cur.id);
    const knight = cur.devCards.find((c) => !c.played && c.type === 'knight' && c.boughtTurn < game.turnNumber);
    if ((isBlockingMe || (cur.knightsPlayed >= 2 && game.largestArmyHolder !== cur.id)) && knight && !game.devCardPlayedThisTurn) {
      game.playDevCard(cur.id, knight.id);
      return true;
    }
    game.rollDice(cur.id);
    return true;
  }

  // 5. 盗賊移動（VPトップの相手を最優先で妨害）
  if (game.phase === 'robber_move') {
    let bestHexId = null;
    let bestScore = -999;
    for (const h of game.board.hexes) {
      if (h.id === game.board.robberHexId) continue;
      let sc = 0;
      let hurtsSelf = false;
      for (const vid of h.vertexIds) {
        const v = game.board.vertices[vid];
        if (!v.owner) continue;
        if (v.owner === cur.id) {
          hurtsSelf = true;
        } else {
          const op = game.getPlayer(v.owner);
          const mult = v.building === 'city' ? 2 : 1;
          sc += mult * (DICE_PIPS[h.number] || 0) * (1 + game.calcVP(op.id, false) * 0.3);
          if (totalCards(op.resources) > 0) sc += 4;
        }
      }
      if (hurtsSelf) sc -= 60;
      if (sc > bestScore) {
        bestScore = sc;
        bestHexId = h.id;
      }
    }
    game.moveRobber(cur.id, bestHexId ?? 0);
    return true;
  }

  // 6. 盗賊強奪
  if (game.phase === 'robber_steal') {
    const targets = [...game.stealTargets].sort((a, b) => game.calcVP(b, false) - game.calcVP(a, false));
    game.stealFrom(cur.id, targets[0]);
    return true;
  }

  // 7. 街道建設カード効果中
  if (game.phase === 'road_building') {
    const valid = game.getValidRoads(cur.id);
    if (valid.length > 0) {
      valid.sort((a, b) => edgeScore(game, b, w, cur.id) - edgeScore(game, a, w, cur.id));
      game.buildRoad(cur.id, valid[0], true);
      return true;
    }
    return false;
  }

  // 8. メインフェーズ
  if (game.phase === 'main') {
    // まず発展カード使用（収穫・独占は建設前に使うと即建設できる！）
    if (!game.devCardPlayedThisTurn) {
      const playable = cur.devCards.find((c) => !c.played && c.type !== 'vp' && c.boughtTurn < game.turnNumber);
      if (playable) {
        if (playable.type === 'year_of_plenty') {
          const sorted = [...RESOURCES].sort((a, b) => {
            const needA = (a === 'ore' || a === 'wheat') ? -1 : 0;
            const needB = (b === 'ore' || b === 'wheat') ? -1 : 0;
            return (cur.resources[a] + needA) - (cur.resources[b] + needB);
          });
          game.playDevCard(cur.id, playable.id, { r1: sorted[0], r2: sorted[1] });
          return true;
        }
        if (playable.type === 'monopoly') {
          let bestRes = 'wheat';
          let bestCnt = -1;
          for (const r of RESOURCES) {
            const cnt = game.players.filter((p) => p.id !== cur.id).reduce((s, p) => s + p.resources[r], 0);
            if (cnt > bestCnt) { bestCnt = cnt; bestRes = r; }
          }
          if (bestCnt >= 2) {
            game.playDevCard(cur.id, playable.id, { resource: bestRes });
            return true;
          }
        }
        const roadsNow = game.getValidRoads(cur.id);
        if (playable.type === 'road_building' && cur.roadsLeft > 0 && roadsNow.length > 0) {
          game.playDevCard(cur.id, playable.id);
          return true;
        }
        if (playable.type === 'knight') {
          game.playDevCard(cur.id, playable.id);
          return true;
        }
      }
    }

    // 騎士カタン（Cities & Knights）専用アクション
    if (game.mode === 'ck') {
      // 1. 進歩カードがあれば積極使用（条件を満たすカードから実行）
      if (cur.progressCards && cur.progressCards.length > 0) {
        const bestMonoRes = [...RESOURCES].sort((a, b) =>
          game.players.filter((p) => p.id !== cur.id).reduce((s, p) => s + p.resources[b], 0) -
          game.players.filter((p) => p.id !== cur.id).reduce((s, p) => s + p.resources[a], 0)
        )[0];
        const bestMonoComm = [...COMMODITIES].sort((a, b) =>
          game.players.filter((p) => p.id !== cur.id).reduce((s, p) => s + (p.commodities?.[b] || 0), 0) -
          game.players.filter((p) => p.id !== cur.id).reduce((s, p) => s + (p.commodities?.[a] || 0), 0)
        )[0];
        const mostOwnedCard = [...RESOURCES, ...COMMODITIES].sort((a, b) => game._getCardCount(cur, b) - game._getCardCount(cur, a))[0];
        for (const pc of cur.progressCards) {
          if (pc.type === 'alchemist') continue; // pre_roll専用
          try {
            game.playProgressCard(cur.id, pc.id, {
              card: mostOwnedCard,
              resource: bestMonoRes,
              commodity: bestMonoComm,
            });
            return true;
          } catch {
            // 条件未達なら次のカードを試す
          }
        }
      }
      // 2. 交易品が貯まっていれば都市開発（学習済み分野優先度でLv1→Lv5＆メトロポリス狙い！）
      const hasCity = game.board.vertices.some((v) => v.owner === cur.id && v.building === 'city');
      if (hasCity) {
        const trackPairs = [
          ['science', 'paper', w.ckSciencePriority || 1.4],
          ['trade', 'cloth', w.ckTradePriority || 1.15],
          ['politics', 'coin', w.ckPoliticsPriority || 1.0],
        ].sort((a, b) => b[2] - a[2]);
        for (const [tk, cm] of trackPairs) {
          const lv = cur.cityTracks[tk] || 0;
          if (lv < 5 && (cur.commodities[cm] || 0) >= lv + 1) {
            game.upgradeCityTrack(cur.id, tk);
            return true;
          }
        }
      }
      // 3. 蛮族防衛＆盗賊対策：騎士の活性化・昇格・雇用・移動
      const alertPos = w.ckBarbarianAlertPos || 3;
      const defTarget = w.ckKnightDefenseTarget || 2;
      const promTarget = w.ckPromoteTarget || 3;
      const actK = game.getValidActivateKnights(cur.id);
      if (actK.length > 0 && (game.ck.barbarianPos >= alertPos || game._getActiveKnightStrength(cur.id) < defTarget)) {
        game.activateKnight(cur.id, actK[0]);
        return true;
      }
      const chaseK = game.getValidChaseRobberKnights(cur.id);
      if (chaseK.length > 0) {
        game.knightChaseRobber(cur.id, chaseK[0]);
        return true;
      }
      const promK = game.getValidPromoteKnights(cur.id);
      if (promK.length > 0 && game._getActiveKnightStrength(cur.id) < promTarget) {
        game.promoteKnight(cur.id, promK[0]);
        return true;
      }
      const spotK = game.getValidKnightSpots(cur.id);
      if (spotK.length > 0 && (game._getActiveKnightStrength(cur.id) < defTarget || game.ck.barbarianPos >= Math.min(6, alertPos + 1))) {
        game.buildKnight(cur.id, spotK[0]);
        return true;
      }
      // 4. 手札が多いなら城壁建設（バースト上限+2）
      const wallV = game.getValidCityWalls(cur.id);
      if (wallV.length > 0 && game.getPlayerHandCount(cur) >= (w.ckWallHandThreshold || 6)) {
        game.buildCityWall(cur.id, wallV[0]);
        return true;
      }
    }

    // 重み付き建設・購入
    const cities = game.getValidCities(cur.id);
    const settlements = game.getValidSettlements(cur.id);
    const roads = game.getValidRoads(cur.id);

    const options = [];
    if (cities.length > 0 && hasResources(cur.resources, BUILD_COSTS.city)) {
      cities.sort((a, b) => vertexScore(game, b, w, cur.id) - vertexScore(game, a, w, cur.id));
      options.push({ score: w.cityBonus, run: () => game.buildCity(cur.id, cities[0]) });
    }
    if (settlements.length > 0 && hasResources(cur.resources, BUILD_COSTS.settlement)) {
      settlements.sort((a, b) => vertexScore(game, b, w, cur.id) - vertexScore(game, a, w, cur.id));
      options.push({ score: w.settlementBonus, run: () => game.buildSettlement(cur.id, settlements[0]) });
    }
    if (game.devDeck.length > 0 && hasResources(cur.resources, BUILD_COSTS.devCard)) {
      options.push({ score: w.devCardBonus, run: () => game.buyDevCard(cur.id) });
    }
    if (roads.length > 0 && hasResources(cur.resources, BUILD_COSTS.road) && (settlements.length === 0 || cur.longestRoadLength >= 4)) {
      roads.sort((a, b) => edgeScore(game, b, w, cur.id) - edgeScore(game, a, w, cur.id));
      options.push({ score: w.roadBonus, run: () => game.buildRoad(cur.id, roads[0]) });
    }

    if (options.length > 0) {
      options.sort((a, b) => b.score - a.score);
      options[0].run();
      return true;
    }

    // 目標達成・バースト回避のための銀行/港トレード
    if (tryGoalBankTrade(game, cur, w)) return true;

    // ボット同士のプレイヤー間交換（1ターン最大1回、あと1枚で都市/開拓地/発展カードが建つ時）
    const tradeTurnKey = `${game.turnNumber}:${cur.id}`;
    if (!game.activeTrade && game._lastBotTradeTurn !== tradeTurnKey) {
      const goals = [];
      if (cities.length > 0) goals.push(BUILD_COSTS.city);
      if (settlements.length > 0) goals.push(BUILD_COSTS.settlement);
      if (game.devDeck.length > 0) goals.push(BUILD_COSTS.devCard);
      for (const cost of goals) {
        const missing = RESOURCES.filter((r) => cur.resources[r] < (cost[r] || 0));
        if (missing.length === 1) {
          const wantRes = missing[0];
          const giveRes = RESOURCES.find((r) => r !== wantRes && cur.resources[r] - (cost[r] || 0) >= 1);
          if (giveRes) {
            // 互いに Win-Win（自分の視点のV(s)勝率が両方プラス）になる相手（人間・ボット両方！）を探す
            const winWinPartners = game.players.filter((op) => {
              if (op.id === cur.id || op.resources[wantRes] < 1 || game.calcVP(op.id, false) >= 9) return false;
              const ev = evaluateWinWinTrade(game, cur, op, { [giveRes]: 1 }, { [wantRes]: 1 }, cur.id);
              return ev.isWinWin;
            });
            if (winWinPartners.length > 0) {
              game._lastBotTradeTurn = tradeTurnKey;
              const hasHumanPartner = winWinPartners.some((op) => !op.isBot);
              // 人間が対象に含まれていて候補が複数いる場合は全員宛で提案（人間の返答を待ってからAIが選択！）
              const targetId = (hasHumanPartner && winWinPartners.length > 1) ? null : winWinPartners[0].id;
              game.proposeTrade(cur.id, { [giveRes]: 1 }, { [wantRes]: 1 }, targetId);
              return true;
            }
          }
        }
      }
    }

    game.endTurn(cur.id);
    return true;
  }

  return false;
}

module.exports = { stepBot, DEFAULT_WEIGHTS, reloadWeights, getLearnedInsights };

  });

  global.CatanEngine = {
    constants: __require('constants'),
    board: __require('board'),
    engine: __require('engine'),
    bot: __require('bot'),
  };
})(window);
