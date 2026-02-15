(function (global) {
  'use strict';

  var ASME = {
    vatRate: 5,
    vesselPriceMatrix: {
      'U2 Single Chamber': {
        '1-3':   { 'Pipe 6"-24"': 3900, 'Shell 24"-80"': 4225, 'Above 80"': 4875, 'Above 2m Dia': 5200 },
        '4-6':   { 'Pipe 6"-24"': 3575, 'Shell 24"-80"': 3900, 'Above 80"': 4550, 'Above 2m Dia': 4875 },
        '7-10':  { 'Pipe 6"-24"': 3250, 'Shell 24"-80"': 3575, 'Above 80"': 4225, 'Above 2m Dia': 4550 },
        '11+':   { 'Pipe 6"-24"': 2925, 'Shell 24"-80"': 3250, 'Above 80"': 3900, 'Above 2m Dia': 4225 }
      },
      'U2 Cladded/HX/Jacket': {
        '1-3':   { 'Pipe 6"-24"': 5070, 'Shell 24"-80"': 5200, 'Above 80"': 5525, 'Above 2m Dia': 6175 },
        '4-6':   { 'Pipe 6"-24"': 4550, 'Shell 24"-80"': 4875, 'Above 80"': 5200, 'Above 2m Dia': 5850 },
        '7-10':  { 'Pipe 6"-24"': 4225, 'Shell 24"-80"': 4550, 'Above 80"': 4875, 'Above 2m Dia': 5525 },
        '11+':   { 'Pipe 6"-24"': 3900, 'Shell 24"-80"': 4225, 'Above 80"': 4550, 'Above 2m Dia': 5200 }
      }
    },
    equipmentTypes: ['U2 Single Chamber', 'U2 Cladded/HX/Jacket'],
    sizeCategories: ['Pipe 6"-24"', 'Shell 24"-80"', 'Above 80"', 'Above 2m Dia'],
    quantityTiers: ['1-3', '4-6', '7-10', '11+'],
    notes: [
      'GOVT TAX (VAT 5%) SHALL BE APPLICABLE ON ALL THE ABOVE RATES.',
      'BASED ON THE VESSEL DIA AND LENGTH, WHICH EVER IS HIGHER, THAT RATE WILL BE APPLICABLE.',
      'VESSEL ABOVE 2 MTRS DIA AND 15MTRS, IN LENGTH ADDITIONAL 20% SHALL APPLY FROM THE BASE RATE ON EVERY 1MTR INCREMENT OF LENGTH.',
      'FOR R STAMP (REPAIR / ALTERATION / RERATING) - RATES SHALL BE BASED ON CASE TO CASE BASIS.',
      'THE ABOVE MENTIONED PRICES ARE CONSIDERED BASED ON RT1 TO RT4 MARKING.',
      'ALL PRESSURE RETAINING ITEMS ARE CONSIDERED WITHOUT IMPACT, HEAT TREATMENT OR ANY OTHER SPECIAL REQUIREMENTS.',
      'THE PRICE MAY VARY DEPENDING UPON ANY ADDITIONAL REQUIREMENTS AS MENTIONED IN NOTE 6.'
    ]
  };

  var TPI = {
    dayRate: 0,
    visitRate: 0,
    holidayMultiplier: 2,
    vatRate: 5,
    repetitiveTestRate: 1300
  };

  function lookupPrice(equipmentType, quantityTier, sizeCategory) {
    var matrix = ASME.vesselPriceMatrix[equipmentType];
    if (!matrix) return null;
    var tier = matrix[quantityTier];
    if (!tier) return null;
    return tier[sizeCategory] || null;
  }

  function calcWithVat(basePrice, vatPct) {
    if (typeof vatPct !== 'number') vatPct = ASME.vatRate;
    return Math.round(basePrice * (1 + vatPct / 100) * 100) / 100;
  }

  global.PricingData = {
    ASME: ASME,
    TPI: TPI,
    lookupPrice: lookupPrice,
    calcWithVat: calcWithVat
  };
})(window);
