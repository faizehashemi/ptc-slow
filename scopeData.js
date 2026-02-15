(function (global) {
  'use strict';

  const ASME = [
    // Certification Support
    { id: 'asme_cs_01', category: 'Certification Support', name: 'QC Manual Review', description: 'Review existing Quality Control Manual as per ASME/NBIC requirements', defaultChecked: true },
    { id: 'asme_cs_02', category: 'Certification Support', name: 'Gap Assessment', description: 'Gap assessment against ASME & NBIC Code', defaultChecked: true },
    { id: 'asme_cs_03', category: 'Certification Support', name: 'WPS/PQR/WPQ Review', description: 'Review welding documents including WPS, PQR, WPQ', defaultChecked: true },
    { id: 'asme_cs_04', category: 'Certification Support', name: 'Design Review', description: 'Review of design specifications, calculations, and drawings', defaultChecked: true },
    { id: 'asme_cs_05', category: 'Certification Support', name: 'Application Assistance', description: 'Assistance in ASME/NBBI Certification application', defaultChecked: true },
    { id: 'asme_cs_06', category: 'Certification Support', name: 'Demonstration Item Support', description: 'Selection and guidance for demonstration item', defaultChecked: true },
    { id: 'asme_cs_07', category: 'Certification Support', name: 'Time Schedule Preparation', description: 'Prepare timeline of ASME review process', defaultChecked: true },

    // QC & Documentation
    { id: 'asme_qc_01', category: 'QC & Documentation', name: 'Material Procurement Review', description: 'Review of procurement processes and traceability', defaultChecked: true },
    { id: 'asme_qc_02', category: 'QC & Documentation', name: 'Calibration System Review', description: 'Review calibration standards & equipment', defaultChecked: true },
    { id: 'asme_qc_03', category: 'QC & Documentation', name: 'NDE Procedure Review', description: 'Review RT/UT/MT/PT procedures & qualifications', defaultChecked: true },
    { id: 'asme_qc_04', category: 'QC & Documentation', name: 'PWHT Procedure Review', description: 'Review post weld heat treatment procedure', defaultChecked: true },

    // AIA On-Site Inspection
    { id: 'asme_ai_01', category: 'AIA On-Site Inspection', name: 'Fit-up Inspection', description: 'Witness fit-up inspection as hold point', defaultChecked: true },
    { id: 'asme_ai_02', category: 'AIA On-Site Inspection', name: 'Welding Monitoring', description: 'Monitor welding activities & WPS compliance', defaultChecked: true },
    { id: 'asme_ai_03', category: 'AIA On-Site Inspection', name: 'NDE Review', description: 'Review RT films, UT/MT/PT reports', defaultChecked: true },
    { id: 'asme_ai_04', category: 'AIA On-Site Inspection', name: 'Hydro Test Witness', description: 'Hydrostatic pressure test witnessing', defaultChecked: true },
    { id: 'asme_ai_05', category: 'AIA On-Site Inspection', name: 'Pneumatic Test Witness', description: 'Witness pneumatic tests', defaultChecked: true },
    { id: 'asme_ai_06', category: 'AIA On-Site Inspection', name: 'Final Internal Inspection', description: 'Internal final visual inspection', defaultChecked: true },
    { id: 'asme_ai_07', category: 'AIA On-Site Inspection', name: 'Final External Inspection', description: 'External final visual inspection', defaultChecked: true },
    { id: 'asme_ai_08', category: 'AIA On-Site Inspection', name: 'Stamp Witnessing', description: 'Witness stamping (U/U2/R)', defaultChecked: true },
    { id: 'asme_ai_09', category: 'AIA On-Site Inspection', name: 'MDR Signoff', description: 'Review and sign-off Manufacturer\'s Data Report', defaultChecked: true },

    // Joint Review
    { id: 'asme_jr_01', category: 'Joint Review', name: 'Pre-Joint Review', description: 'Pre-Joint Review audit & readiness check', defaultChecked: true },
    { id: 'asme_jr_02', category: 'Joint Review', name: 'Corrective Action Support', description: 'Assistance in closing NCRs before JR', defaultChecked: true },
    { id: 'asme_jr_03', category: 'Joint Review', name: 'Joint Review Support', description: 'Participation during ASME/NBBI Joint Review', defaultChecked: true }
  ];

  const TPI = [
    // Welding
    { id: 'tpi_weld_01', category: 'Welding', name: 'WPS Review', description: 'Review of Welding Procedure Specification', defaultChecked: true },
    { id: 'tpi_weld_02', category: 'Welding', name: 'PQR Witness', description: 'Witness Procedure Qualification Record testing', defaultChecked: true },
    { id: 'tpi_weld_03', category: 'Welding', name: 'WQT/WPQT', description: 'Witness Welder Performance Qualification Tests', defaultChecked: true },
    { id: 'tpi_weld_04', category: 'Welding', name: 'Lab Testing', description: 'Witness destructive testing (bend, tensile, impact)', defaultChecked: true },

    // Material
    { id: 'tpi_mat_01', category: 'Material', name: 'MTC Review', description: 'Review & verify Material Test Certificates', defaultChecked: true },
    { id: 'tpi_mat_02', category: 'Material', name: 'PMI', description: 'Witness Positive Material Identification', defaultChecked: true },
    { id: 'tpi_mat_03', category: 'Material', name: 'Hardness Test', description: 'Witness hardness testing', defaultChecked: true },
    { id: 'tpi_mat_04', category: 'Material', name: 'Dimensional Check', description: 'Witness measurements and dimensions', defaultChecked: true },

    // Fabrication
    { id: 'tpi_fab_01', category: 'Fabrication', name: 'Fit-up Inspection', description: 'Fit-up witnessing as per ITP', defaultChecked: true },
    { id: 'tpi_fab_02', category: 'Fabrication', name: 'Visual Welding Inspection', description: 'Visual inspection during/after welding', defaultChecked: true },
    { id: 'tpi_fab_03', category: 'Fabrication', name: 'NDE Witness', description: 'Witness RT/UT/MT/PT as per ITP', defaultChecked: true },
    { id: 'tpi_fab_04', category: 'Fabrication', name: 'Hydro Test Witness', description: 'Hydrostatic test witnessing', defaultChecked: true },
    { id: 'tpi_fab_05', category: 'Fabrication', name: 'Pneumatic Test Witness', description: 'Pneumatic test witnessing', defaultChecked: true },
    { id: 'tpi_fab_06', category: 'Fabrication', name: 'Leak Test Witness', description: 'Witness leak tests', defaultChecked: true },

    // Valve Inspection
    { id: 'tpi_valve_01', category: 'Valve Inspection', name: 'Hydro Test', description: 'Valve hydrostatic test as per API', defaultChecked: true },
    { id: 'tpi_valve_02', category: 'Valve Inspection', name: 'Seat Leak Test', description: 'Witness valve seat leak & performance tests', defaultChecked: true },
    { id: 'tpi_valve_03', category: 'Valve Inspection', name: 'Torque Test', description: 'Witness torque testing', defaultChecked: true },
    { id: 'tpi_valve_04', category: 'Valve Inspection', name: 'Functional Test', description: 'Functional test as per client/API standards', defaultChecked: true },

    // Painting/Coating
    { id: 'tpi_paint_01', category: 'Painting/Coating', name: 'Surface Preparation', description: 'Check blasting & surface prep', defaultChecked: true },
    { id: 'tpi_paint_02', category: 'Painting/Coating', name: 'Climatic Condition Check', description: 'Verify dew point, humidity, temperature', defaultChecked: true },
    { id: 'tpi_paint_03', category: 'Painting/Coating', name: 'DFT Measurement', description: 'Dry film thickness measurement', defaultChecked: true },
    { id: 'tpi_paint_04', category: 'Painting/Coating', name: 'Holiday Test', description: 'Witness holiday test', defaultChecked: true },

    // Documentation
    { id: 'tpi_doc_01', category: 'Documentation', name: 'ITP Review', description: 'Review Inspection & Test Plan', defaultChecked: true },
    { id: 'tpi_doc_02', category: 'Documentation', name: 'Report Review', description: 'Review of inspection documents & reports', defaultChecked: true },
    { id: 'tpi_doc_03', category: 'Documentation', name: 'Certificate Review', description: 'Review calibration, test, and compliance certificates', defaultChecked: true },
    { id: 'tpi_doc_04', category: 'Documentation', name: 'Dossier/MDR Review', description: 'Review full documentation package', defaultChecked: true },

    // Final
    { id: 'tpi_final_01', category: 'Final', name: 'Final Inspection', description: 'Final visual & dimensional inspection', defaultChecked: true },
    { id: 'tpi_final_02', category: 'Final', name: 'Packing & Marking Check', description: 'Witness packing, marking & tagging', defaultChecked: true },
    { id: 'tpi_final_03', category: 'Final', name: 'Release Note', description: 'Release/dispatch clearance', defaultChecked: true }
  ];

  function getCategories(type) {
    const items = type === 'ASME' ? ASME : TPI;
    const cats = [];
    const seen = {};
    items.forEach(function (item) {
      if (!seen[item.category]) {
        seen[item.category] = true;
        cats.push(item.category);
      }
    });
    return cats;
  }

  function getItemsByCategory(type, category) {
    var items = type === 'ASME' ? ASME : TPI;
    return items.filter(function (item) { return item.category === category; });
  }

  global.ScopeData = {
    ASME: ASME,
    TPI: TPI,
    getCategories: getCategories,
    getItemsByCategory: getItemsByCategory
  };
})(window);
