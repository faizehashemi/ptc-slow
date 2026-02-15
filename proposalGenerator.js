(function (global) {
  'use strict';

  var defaultData = {
    proposal_type: 'TPI',
    ref_no: 'ADH-PTC-TPI-2025-158/PC/ZC',
    revision: '00',
    date: '',
    company_name: 'ARABIAN INDUSTRIES LLC - GCC',
    branch: 'Branch - Abu Dhabi 1',
    address_block: 'PO Box. 39646, Shining Towers,\nTower 1, Level 21, Unit 2101\nAbu Dhabi, UAE',
    tel: '+971 2 639 6166',
    fax: '+971 2 639 6155',
    direct_no: '050 809 2159',
    client_location: '',
    rn_number: '',
    internal_reference: '',
    subject_line: '',
    contact_persons: '[]',
    scope_items: '[]',
    // Payment
    payment_milestones: '',
    payment_timeline: '30',
    bank_details_id: 'default',
    lpo_required: 'false',
    // Footer
    validity_period: '30 calendar days',
    prepared_by: '',
    prepared_by_contact: '',
    signature_authority: '',
    accepting_person_name: '',
    accepting_person_designation: '',
    // ASME specific
    asme_cert_u: 'false',
    asme_cert_u2: 'true',
    asme_cert_r: 'false',
    asme_cert_nbic: 'false',
    asme_demo_item_desc: '',
    asme_jr_visits: '1',
    asme_pjr_visits: '1',
    asme_equipment_type: '',
    asme_stamp_type: 'U2',
    asme_size_category: '',
    asme_quantity: '',
    asme_unit_price: '',
    asme_price_with_vat: '',
    // TPI specific
    tpi_day_rate: '',
    tpi_visit_rate: '',
    tpi_holiday_multiplier: '2',
    tpi_vat_rate: '5',
    tpi_repetitive_test_rate: '1300',
    tpi_loc_client_workshop: 'true',
    tpi_loc_independent_lab: 'false',
    tpi_lab_name: '',
    tpi_loc_material_yard: 'false',
    tpi_loc_factory_site: 'false',
    tpi_visit_type: '8hr_day',
    tpi_ndt_responsibility: 'client',
    // Legacy compat
    person1_name: '',
    person1_title: '',
    person2_name: '',
    person2_title: ''
  };

  var letterheadPath = 'letterhead.png';
  var letterheadPromise = null;

  function normalizeData(raw) {
    raw = raw || {};
    var normalized = {};
    var key;
    for (key in defaultData) {
      if (defaultData.hasOwnProperty(key)) {
        normalized[key] = (raw[key] !== undefined && raw[key] !== null && raw[key] !== '') ? raw[key] : defaultData[key];
      }
    }
    // Copy any extra keys from raw
    for (key in raw) {
      if (raw.hasOwnProperty(key) && !(key in normalized)) {
        normalized[key] = raw[key];
      }
    }
    if (!normalized.date) {
      normalized.date = new Date().toISOString().split('T')[0];
    }
    return normalized;
  }

  function parseJSON(str, fallback) {
    if (Array.isArray(str)) return str;
    try { return JSON.parse(str); } catch (e) { return fallback || []; }
  }

  function formatDate(dateInput) {
    if (!dateInput) dateInput = new Date().toISOString().split('T')[0];
    var d = new Date(dateInput);
    if (isNaN(d.getTime())) return '25th October, 2025';
    var day = d.getDate();
    var monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    var month = monthNames[d.getMonth()];
    var year = d.getFullYear();
    var suf = (day === 1 || day === 21 || day === 31) ? 'st'
      : (day === 2 || day === 22) ? 'nd'
      : (day === 3 || day === 23) ? 'rd' : 'th';
    return day + suf + ' ' + month + ', ' + year;
  }

  function formatDateShort(dateInput) {
    if (!dateInput) return '25 OCT 25';
    var d = new Date(dateInput);
    if (isNaN(d.getTime())) return '25 OCT 25';
    var day = d.getDate();
    var monthNames = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
    return day + ' ' + monthNames[d.getMonth()] + ' ' + d.getFullYear().toString().slice(-2);
  }

  function loadLetterhead(src) {
    src = src || letterheadPath;
    if (letterheadPromise) return letterheadPromise;
    letterheadPromise = new Promise(function (resolve, reject) {
      var img = new Image();
      img.src = src;
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('Could not load letterhead image.')); };
    });
    return letterheadPromise;
  }

  // ================================================================
  // Main entry point — routes to TPI or ASME
  // ================================================================
  async function generatePdf(rawData, options) {
    if (!global.jspdf || !global.jspdf.jsPDF) {
      throw new Error('jsPDF is required before generating the PDF.');
    }
    options = options || {};
    var data = normalizeData(rawData);
    var jsPDF = global.jspdf.jsPDF;
    var doc = new jsPDF('p', 'mm', 'a4');
    var img = await loadLetterhead(options.letterheadPath || letterheadPath);
    var ctx = {
      doc: doc, img: img, data: data,
      pageWidth: 210, pageHeight: 297,
      refNo: data.ref_no,
      revision: data.revision,
      displayDate: formatDate(data.date),
      shortDate: formatDateShort(data.date),
      contacts: parseJSON(data.contact_persons, []),
      scopeItems: parseJSON(data.scope_items, []),
      leftMargin: 15, rightMargin: 195
    };
    ctx.contentWidth = ctx.rightMargin - ctx.leftMargin;

    // Backwards compat: if no contacts but legacy person fields exist, build contacts
    if (ctx.contacts.length === 0) {
      if (data.person1_name) ctx.contacts.push({ name: data.person1_name, title: data.person1_title || '' });
      if (data.person2_name) ctx.contacts.push({ name: data.person2_name, title: data.person2_title || '' });
    }

    if (data.proposal_type === 'ASME') {
      generateAsmeProposal(ctx);
    } else {
      generateTpiProposal(ctx);
    }

    // Save / download
    if (options.download !== false) {
      var filename = options.filename || (ctx.refNo.replace(/\//g, '-') + '_Proposal.pdf');
      if (global.electronAPI && global.electronAPI.savePdf) {
        var pdfBytes = doc.output('arraybuffer');
        var result = await global.electronAPI.savePdf(Array.from(new Uint8Array(pdfBytes)), filename);
        if (result.success) console.log('PDF saved to:', result.filePath);
        else if (!result.canceled) console.error('Failed to save PDF:', result.error);
      } else {
        doc.save(filename);
      }
    }
    return doc;
  }

  // ================================================================
  // Shared drawing helpers
  // ================================================================
  function addLetterhead(ctx) {
    ctx.doc.addImage(ctx.img, 'PNG', 0, 0, ctx.pageWidth, ctx.pageHeight);
  }

  function newPage(ctx) {
    ctx.doc.addPage();
    addLetterhead(ctx);
  }

  function drawHeader(ctx, pageNum, totalPages, serviceTitle, serviceDesc) {
    var doc = ctx.doc;
    serviceTitle = serviceTitle || 'Third Party Inspection Services';
    serviceDesc = serviceDesc || 'WITNESS AND CERTIFICATION OF PQT, WPS,\nWPQR, VALVE TEST, MATERIAL INSPECTION, 3.2\nCERTIFICATION, LAB TESTS, PAINTING INSPECTION\nAND REVIEW OF DOCUMENTS';

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);

    var headers = ['Revision\nNo.', 'Date Issued', serviceTitle, 'Ref. No.', 'Page\nNo.'];
    var values = [ctx.revision, ctx.shortDate, serviceDesc, ctx.refNo, pageNum + '\nof ' + totalPages];

    var startX = 15, startY = 60;
    var colWidths = [20, 25, 85, 45, 15];
    var headerRowHeight = 10, valueRowHeight = 10;
    var totalHeight = headerRowHeight + valueRowHeight;
    var totalWidth = colWidths.reduce(function (a, b) { return a + b; }, 0);

    doc.setDrawColor(0);
    doc.setLineWidth(0.2);
    doc.setFillColor(255, 255, 255);
    doc.rect(startX, startY, totalWidth, totalHeight, 'F');
    doc.rect(startX, startY, totalWidth, totalHeight);

    var currentX = startX;
    for (var i = 0; i < colWidths.length - 1; i++) {
      currentX += colWidths[i];
      doc.line(currentX, startY, currentX, startY + totalHeight);
    }
    doc.line(startX, startY + headerRowHeight, startX + totalWidth, startY + headerRowHeight);

    currentX = startX;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    for (var i = 0; i < headers.length; i++) {
      var lines = headers[i].split('\n');
      var y = startY + 4;
      lines.forEach(function (line) {
        doc.text(line, currentX + colWidths[i] / 2, y, { align: 'center' });
        y += 3.5;
      });
      currentX += colWidths[i];
    }

    doc.setFont('helvetica', 'bold');
    currentX = startX;
    for (var i = 0; i < values.length; i++) {
      doc.setFontSize(i === 2 ? 6.5 : 8);
      var maxW = colWidths[i] - 2;
      var vLines = doc.splitTextToSize(values[i], maxW);
      var vy = startY + headerRowHeight + 4;
      vLines.forEach(function (line) {
        doc.text(line, currentX + colWidths[i] / 2, vy, { align: 'center' });
        vy += 3.5;
      });
      currentX += colWidths[i];
    }

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);
    return startY + totalHeight;
  }

  function drawCoverPage(ctx, mainTitle, subjectText) {
    addLetterhead(ctx);
    var doc = ctx.doc;
    var pw = ctx.pageWidth;

    var left = 10, top = 55, width = pw - 20, height = 100;
    doc.setDrawColor(0);
    doc.rect(left, top, width, height);

    var row1 = top + 12, row2 = top + 24, row3 = top + 40;
    doc.line(left, row1, left + width, row1);
    doc.line(left, row2, left + width, row2);
    doc.line(left, row3, left + width, row3);

    // Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(0, 0, 0);
    doc.text('PROMINENT TEAM CONSULTANCY LLC \u2013 COMMERCIAL / TECHNICAL PROPOSAL', pw / 2, top + 8, { align: 'center' });

    // Main title (red)
    doc.setTextColor(180, 0, 0);
    doc.setFontSize(13);
    doc.text(mainTitle, pw / 2, row1 + 7, { align: 'center' });

    // Subject description
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(8);
    var descLines = doc.splitTextToSize(subjectText, width - 8);
    doc.text(descLines, pw / 2, row2 + 10, { align: 'center' });

    // Grid
    var gridTop = row3;
    var gridHeight = top + height - gridTop;
    var col1Width = 50, col3Width = 60, col2Width = width - col1Width - col3Width;
    var x1 = left, x2 = left + col1Width, x3 = left + col1Width + col2Width;

    doc.line(x2, gridTop, x2, gridTop + gridHeight);
    doc.line(x3, gridTop, x3, gridTop + gridHeight);

    var rowRef = gridTop + 15, rowRev = gridTop + 30;
    doc.line(x1, rowRef, x2, rowRef);
    doc.line(x1, rowRev, x2, rowRev);

    // Left column labels
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.setFont('helvetica', 'italic');
    doc.text('Ref. No.', x1 + 2, gridTop + 10);
    doc.text('Revision', x1 + 2, rowRef + 10);
    doc.text('Date', x1 + 2, rowRev + 10);

    // Left column values
    doc.setTextColor(180, 0, 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(doc.splitTextToSize(ctx.refNo, col1Width - 4), x1 + 2, gridTop + 5);
    doc.text(ctx.revision, x1 + 2, rowRef + 5);
    doc.text(doc.splitTextToSize(ctx.displayDate, col1Width - 4), x1 + 2, rowRev + 5);

    // Middle column
    var middleY = gridTop + 6;
    doc.setFontSize(9);
    doc.splitTextToSize(ctx.data.company_name, col2Width - 4).forEach(function (line) {
      doc.text(line, x2 + 2, middleY); middleY += 4.5;
    });
    if (ctx.data.branch) {
      doc.splitTextToSize(ctx.data.branch, col2Width - 4).forEach(function (line) {
        doc.text(line, x2 + 2, middleY); middleY += 4.5;
      });
    }
    middleY += 1;
    doc.setFontSize(8);
    (ctx.data.address_block || '').split(/\r?\n/).forEach(function (line) {
      doc.splitTextToSize(line, col2Width - 4).forEach(function (wl) {
        doc.text(wl, x2 + 2, middleY); middleY += 4;
      });
    });
    middleY += 2;
    doc.text('T ' + ctx.data.tel, x2 + 2, middleY); middleY += 4.5;
    doc.text('F ' + ctx.data.fax, x2 + 2, middleY); middleY += 4.5;
    doc.text('Direct No: ' + ctx.data.direct_no, x2 + 2, middleY);

    // Right column — dynamic contacts
    var rightY = gridTop + 6;
    doc.setFontSize(9);
    ctx.contacts.forEach(function (contact, idx) {
      if (idx > 0) {
        rightY += 2;
        doc.text('&', x3 + 2, rightY);
        rightY += 5;
      }
      if (contact.name) {
        doc.splitTextToSize(contact.name, col3Width - 4).forEach(function (line) {
          doc.text(line, x3 + 2, rightY); rightY += 4.5;
        });
      }
      if (contact.title) {
        doc.setFont('helvetica', 'normal');
        doc.splitTextToSize(contact.title, col3Width - 4).forEach(function (line) {
          doc.text(line, x3 + 2, rightY); rightY += 4.5;
        });
        doc.setFont('helvetica', 'bold');
      }
    });
  }

  function drawScopeSection(ctx, y) {
    var doc = ctx.doc;
    var lm = ctx.leftMargin;
    var cw = ctx.contentWidth;
    var items = ctx.scopeItems;

    if (!items || items.length === 0) return y;

    // Group by category (derive from id prefix)
    var currentCat = '';
    items.forEach(function (item) {
      // Check for page overflow
      if (y > 255) {
        newPage(ctx);
        y = drawHeader(ctx, '', '', ctx._headerServiceTitle, ctx._headerServiceDesc) + 12;
      }

      // Try to get category from ScopeData
      var cat = '';
      if (global.ScopeData) {
        var type = ctx.data.proposal_type || 'TPI';
        var allItems = type === 'ASME' ? global.ScopeData.ASME : global.ScopeData.TPI;
        var found = allItems.find(function (si) { return si.id === item.id; });
        if (found) cat = found.category;
      }

      if (cat && cat !== currentCat) {
        currentCat = cat;
        y += 3;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.text(cat, lm, y);
        y += 6;
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      var bullet = '\u2022 ' + item.name + ': ' + item.description;
      var lines = doc.splitTextToSize(bullet, cw - 5);
      lines.forEach(function (line) {
        doc.text(line, lm + 2, y);
        y += 5;
      });
    });

    return y;
  }

  function drawSignaturePage(ctx, y) {
    var doc = ctx.doc;
    var data = ctx.data;
    var lm = ctx.leftMargin;
    var rm = ctx.rightMargin;
    var cw = ctx.contentWidth;

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('IDENTIFICATION AND SIGNATURE', lm, y);
    y += 8;

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    var sigIntro = 'We trust that our proposal meets your requirements. Should you have any queries or require further clarification, please do not hesitate to contact us. We look forward to the opportunity of working with ' + data.company_name + '.';
    doc.splitTextToSize(sigIntro, cw).forEach(function (line) {
      doc.text(line, lm, y); y += 5;
    });

    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.text('For PROMINENT TEAM CONSULTANCY LLC', lm, y);
    y += 10;
    doc.setFont('helvetica', 'normal');

    var signBlockHeight = 50;
    var colWidth = (rm - lm) / 3;
    var roles = ['Prepared By', 'Checked By', 'Approved By'];

    for (var i = 0; i < 3; i++) {
      var x = lm + i * colWidth;
      doc.rect(x, y, colWidth - 3, signBlockHeight);
      var innerY = y + 6;
      doc.setFont('helvetica', 'bold');
      doc.text(roles[i], x + 3, innerY); innerY += 8;
      doc.setFont('helvetica', 'normal');

      if (i === 0 && data.prepared_by) {
        doc.text('Name : ' + data.prepared_by, x + 3, innerY); innerY += 7;
      } else {
        doc.text('Name : __________________________', x + 3, innerY); innerY += 7;
      }
      doc.text('Position : ________________________', x + 3, innerY); innerY += 7;
      doc.text('Signature : ______________________', x + 3, innerY); innerY += 7;
      doc.text('Date : __________________________', x + 3, innerY);
    }

    y += signBlockHeight + 10;

    // Acceptance block
    if (data.accepting_person_name || data.accepting_person_designation) {
      y += 5;
      doc.setFont('helvetica', 'bold');
      doc.text('ACCEPTED BY CLIENT', lm, y);
      y += 8;
      doc.setFont('helvetica', 'normal');
      doc.text('Name: ' + (data.accepting_person_name || '________________________'), lm, y); y += 7;
      doc.text('Designation: ' + (data.accepting_person_designation || '________________________'), lm, y); y += 7;
      doc.text('Signature: ________________________', lm, y); y += 7;
      doc.text('Date: ________________________', lm, y);
    }

    return y;
  }

  function drawGeneralTermsPage(ctx, pageNum, totalPages) {
    addLetterhead(ctx);
    var y = drawHeader(ctx, pageNum, totalPages, ctx._headerServiceTitle, ctx._headerServiceDesc) + 15;
    var doc = ctx.doc;
    var lm = ctx.leftMargin;
    var cw = ctx.contentWidth;

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    if (pageNum === ctx._appendixStartPage) {
      doc.text('APPENDIX A \u2013 GENERAL TERMS AND CONDITIONS OF SERVICE', lm, y);
    } else {
      doc.text('APPENDIX A \u2013 GENERAL TERMS AND CONDITIONS OF SERVICE (continued)', lm, y);
    }
    y += 10;

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    var texts = [
      'These services are provided subject to PTC LLC\'s standard General Terms and Conditions of Service.',
      'In the event of any conflict between this proposal and the General Terms and Conditions of Service, the latter shall prevail unless specifically agreed otherwise in writing.',
      'The General Terms and Conditions cover, among other things, the definitions, application, obligations of the parties, limitation of liability, insurance, confidentiality, intellectual property, dispute resolution and governing law.',
      'A full copy of the current General Terms and Conditions of Service is deemed to be attached to, and to form an integral part of, this proposal.'
    ];
    texts.forEach(function (par) {
      doc.splitTextToSize(par, cw).forEach(function (line) {
        doc.text(line, lm, y); y += 5;
      });
      y += 2;
    });
  }

  // ================================================================
  // TPI Proposal Generator
  // ================================================================
  function generateTpiProposal(ctx) {
    var doc = ctx.doc;
    var data = ctx.data;
    var totalPages = 18;
    ctx._headerServiceTitle = 'Third Party Inspection Services';
    ctx._headerServiceDesc = 'WITNESS AND CERTIFICATION OF PQT, WPS,\nWPQR, VALVE TEST, MATERIAL INSPECTION, 3.2\nCERTIFICATION, LAB TESTS, PAINTING INSPECTION\nAND REVIEW OF DOCUMENTS';
    ctx._appendixStartPage = 7;

    var subject = data.subject_line || 'WITNESS AND CERTIFICATION OF PQT, WPS, WPQR, VALVE TEST, MATERIAL INSPECTION, 3.2 CERTIFICATION, LAB TESTS, PAINTING INSPECTION AND REVIEW OF DOCUMENTS';

    // Page 1 — Cover
    drawCoverPage(ctx, 'THIRD PARTY INSPECTION SERVICES', subject);

    // Page 2 — TOC
    newPage(ctx);
    var y = drawHeader(ctx, 2, totalPages) + 15;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('TABLE OF CONTENTS', ctx.pageWidth / 2, y, { align: 'center' });
    y += 15;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    var tocItems = [
      ['1', 'INTRODUCTION', '3'], ['2', 'SCOPE OF WORK', '3'],
      ['3', 'REPORTING', '4'], ['4', 'FEES', '5'],
      ['5', 'TERMS OF PAYMENT', '5'], ['6', 'VALIDITY OF THIS PROPOSAL', '5'],
      ['7', 'SPECIAL CONDITIONS', '5'], ['8', 'IDENTIFICATION AND SIGNATURE', '6']
    ];
    tocItems.forEach(function (item) {
      doc.text(item[0], 30, y); doc.text(item[1], 45, y); doc.text(item[2], 170, y);
      y += 8;
    });

    // Page 3 — Introduction & Scope
    newPage(ctx);
    y = drawHeader(ctx, 3, totalPages) + 12;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('1. INTRODUCTION', ctx.leftMargin, y);
    y += 8;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    var introText = 'Prominent Team Consultancy LLC (PTC) has prepared this proposal document (Ref. ' + ctx.refNo + ', dated ' + ctx.displayDate + ') after receiving a request from ' + data.company_name + ' ' + data.branch + ', to carry out ' + subject + ' in ' + (data.client_location || 'Abu Dhabi, UAE') + '.';
    doc.splitTextToSize(introText, ctx.contentWidth).forEach(function (line) {
      doc.text(line, ctx.leftMargin, y); y += 5;
    });
    y += 3;
    doc.text('Prominent Team Consultancy LLC is an ADNOC Approved Company', ctx.leftMargin, y); y += 5;
    doc.text('& Accredited to: ISO 17020 by EIAC', ctx.leftMargin, y); y += 5;
    doc.text('Certifications: ISO 9001:2015, ISO 14001:2015 and ISO 45001:2018', ctx.leftMargin, y);

    // Test locations
    y += 8;
    var locs = [];
    if (data.tpi_loc_client_workshop === 'true') locs.push('Client Workshop');
    if (data.tpi_loc_independent_lab === 'true') locs.push('Independent Lab' + (data.tpi_lab_name ? ' (' + data.tpi_lab_name + ')' : ''));
    if (data.tpi_loc_material_yard === 'true') locs.push('Material Yard');
    if (data.tpi_loc_factory_site === 'true') locs.push('Factory Site');
    if (locs.length) {
      doc.setFont('helvetica', 'bold');
      doc.text('Test Locations: ', ctx.leftMargin, y);
      doc.setFont('helvetica', 'normal');
      doc.text(locs.join(', '), ctx.leftMargin + doc.getTextWidth('Test Locations: '), y);
      y += 6;
    }

    // NDT Responsibility
    var ndtMap = { client: 'Client Arranged', ptc: 'PTC Arranged', third_party: 'Third-party Arranged' };
    doc.setFont('helvetica', 'bold');
    doc.text('NDT Responsibility: ', ctx.leftMargin, y);
    doc.setFont('helvetica', 'normal');
    doc.text(ndtMap[data.tpi_ndt_responsibility] || 'Client Arranged', ctx.leftMargin + doc.getTextWidth('NDT Responsibility: '), y);

    y += 10;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('2. SCOPE OF WORK', ctx.leftMargin, y);
    y += 8;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');

    // Dynamic scope items
    if (ctx.scopeItems.length > 0) {
      y = drawScopeSection(ctx, y);
    } else {
      // Fallback to original hardcoded scope
      doc.text('Ref : ' + data.company_name + ', mail dated on 24.10.2025', ctx.leftMargin, y);
      y += 7;
      doc.setFont('helvetica', 'bold');
      doc.text('Certification of Welding Procedure Qualification:', ctx.leftMargin, y); y += 6;
      doc.setFont('helvetica', 'normal');
      var scopeText1 = 'PTC LLC Sr. Surveyor / Authorized Inspector will witness the following to certify the welding procedures according to applicable standards.';
      doc.splitTextToSize(scopeText1, ctx.contentWidth).forEach(function (line) { doc.text(line, ctx.leftMargin, y); y += 5; });
      y += 2;
      ['\u2022 Review of proposed Welding Procedure Specification (WPS) before the test.',
       '\u2022 Witness of Welding Procedure Qualification Tests (WPQT)',
       '\u2022 Review and endorse of NDT Reports',
       '\u2022 Witness Mechanical tests at independent Laboratory',
       '\u2022 Review and endorse of WPS & WPQR'
      ].forEach(function (b) {
        doc.splitTextToSize(b, ctx.contentWidth - 5).forEach(function (line) { doc.text(line, ctx.leftMargin + 2, y); y += 5; });
      });
    }

    // Page 4 — Scope continued & Reporting
    newPage(ctx);
    y = drawHeader(ctx, 4, totalPages) + 12;

    if (ctx.scopeItems.length === 0) {
      // Original hardcoded content
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
      doc.text('Reviewing of WPS/PQR and Renewal Welder Performance Qualification', ctx.leftMargin, y); y += 6;
      doc.setFont('helvetica', 'normal');
      ['\u2022 Review of Existing Welding Procedure Qualification and endorsing Welding Procedure Specification.',
       '\u2022 Renewal of Welder / Welding Operator Performance Qualification.',
       '\u2022 Renewal of Welder / Welding Operator Performance Qualification shall be based on records submitted by ' + data.company_name + ' LLC QC personnel for that Welder / Welding Operator for that welding process within the past six months.'
      ].forEach(function (b) {
        doc.splitTextToSize(b, ctx.contentWidth - 5).forEach(function (line) { doc.text(line, ctx.leftMargin + 2, y); y += 5; });
      });
      y += 5;
      doc.setFont('helvetica', 'bold');
      doc.text('Witness Valve Test, Material Inspection, 3.2 Certification, Lab test Witness and Painting', ctx.leftMargin, y); y += 6;
      doc.setFont('helvetica', 'normal');
      var valveIntro = 'PTC LLC Senior Surveyor / Authorized Inspector will witness tests / inspections and review documents related to the following activities as per applicable codes, standards and approved procedures:';
      doc.splitTextToSize(valveIntro, ctx.contentWidth).forEach(function (line) { doc.text(line, ctx.leftMargin, y); y += 5; });
      y += 2;
      ['\u2022 Witness valve pressure / functional tests, visual and dimensional inspection as per approved procedures / standards.',
       '\u2022 Material identification and review of Material Test Certificates (MTC).',
       '\u2022 Review and endorsement of EN 10204 3.2 certification and associated documentation.',
       '\u2022 Witness laboratory tests as required and review of test reports.',
       '\u2022 Witness and review of painting / coating inspection and related reports.',
       '\u2022 Review and endorse related QA/QC documentation as applicable.'
      ].forEach(function (b) {
        doc.splitTextToSize(b, ctx.contentWidth - 5).forEach(function (line) { doc.text(line, ctx.leftMargin + 2, y); y += 5; });
      });
    }

    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('3. REPORTING', ctx.leftMargin, y); y += 7;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    ['PTC LLC will bring to the notice of ' + data.company_name + ' any irregularity, non-conformance or deviation noticed during the execution of the above scope of work.',
     'A detailed inspection / certification report shall be issued after completion of each activity, summarizing the observations, results and conclusions of PTC LLC based on the approved codes, standards and procedures.'
    ].forEach(function (par) {
      doc.splitTextToSize(par, ctx.contentWidth).forEach(function (line) { doc.text(line, ctx.leftMargin, y); y += 5; });
      y += 2;
    });

    // Page 5 — Fees, Payment, Validity, Special Conditions
    newPage(ctx);
    y = drawHeader(ctx, 5, totalPages) + 12;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('4. FEES', ctx.leftMargin, y); y += 7;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');

    var dayRate = data.tpi_day_rate || '______';
    var visitRate = data.tpi_visit_rate || '______';
    var holidayMult = data.tpi_holiday_multiplier || '2';
    var vatRate = data.tpi_vat_rate || '5';
    var repRate = data.tpi_repetitive_test_rate || '1,300';

    var feesIntro = 'Our fees for the above scope of work are based on the following indicative rates:';
    doc.splitTextToSize(feesIntro, ctx.contentWidth).forEach(function (line) { doc.text(line, ctx.leftMargin, y); y += 5; });
    y += 3;

    var visitTypeMap = { '8hr_day': '8-hour day', '4hr_visit': '4-hour visit', 'holiday_2x': 'Holiday (2x)' };
    var feeLines = [
      '\u2022 Senior Surveyor / Authorized Inspector day rate (8 hrs): AED ' + dayRate + ' per day.',
      '\u2022 Visit rate (4 hrs): AED ' + visitRate + ' per visit.',
      '\u2022 Holiday multiplier: ' + holidayMult + 'x the applicable rate.',
      '\u2022 Repetitive test rate: AED ' + repRate + ' + VAT per test.',
      '\u2022 VAT: ' + vatRate + '% applicable on all rates.',
      '\u2022 Primary visit type: ' + (visitTypeMap[data.tpi_visit_type] || '8-hour day') + '.',
      '\u2022 Standby rate (if Inspector is mobilized but work is not ready): 50% of the applicable day rate.',
      '\u2022 Travel, visa, accommodation and local transportation (if any) will be charged at actuals.',
      '\u2022 Any additional scope requested by ' + data.company_name + ' beyond Section 2 will be charged based on mutually agreed rates.'
    ];
    feeLines.forEach(function (item) {
      doc.splitTextToSize(item, ctx.contentWidth - 5).forEach(function (line) { doc.text(line, ctx.leftMargin + 2, y); y += 5; });
    });

    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('5. TERMS OF PAYMENT', ctx.leftMargin, y); y += 7;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');

    var payTimeline = data.payment_timeline || '30';
    var payText1 = 'Invoices shall be raised upon completion of the services or at agreed milestones.' + (data.payment_milestones ? ' Payment milestones: ' + data.payment_milestones + '.' : '');
    var payText2 = 'Payment terms are ' + payTimeline + ' days from the date of invoice, unless otherwise agreed in writing between PTC LLC and ' + data.company_name + '.';
    [payText1, payText2].forEach(function (par) {
      doc.splitTextToSize(par, ctx.contentWidth).forEach(function (line) { doc.text(line, ctx.leftMargin, y); y += 5; });
      y += 2;
    });
    if (data.lpo_required === 'true') {
      doc.text('\u2022 Local Purchase Order (LPO) is required before commencement of work.', ctx.leftMargin + 2, y);
      y += 6;
    }

    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('6. VALIDITY OF THIS PROPOSAL', ctx.leftMargin, y); y += 7;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    var validityText = 'This proposal is valid for ' + (data.validity_period || '30 calendar days') + ' from the date of issue. After this period, PTC LLC reserves the right to review and revise the proposal if required.';
    doc.splitTextToSize(validityText, ctx.contentWidth).forEach(function (line) { doc.text(line, ctx.leftMargin, y); y += 5; });

    y += 7;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('7. SPECIAL CONDITIONS', ctx.leftMargin, y); y += 7;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    ['\u2022 This proposal is based on the understanding that all required facilities, access, utilities and safety arrangements are provided by ' + data.company_name + ' at no cost to PTC LLC.',
     '\u2022 All work will be carried out in accordance with applicable health, safety and environmental regulations.',
     '\u2022 Any delays or interruptions not attributable to PTC LLC may be chargeable at the applicable standby rates.',
     '\u2022 The services are subject to PTC LLC\'s standard General Terms and Conditions of Service (Appendix A).'
    ].forEach(function (item) {
      doc.splitTextToSize(item, ctx.contentWidth).forEach(function (line) { doc.text(line, ctx.leftMargin, y); y += 5; });
    });

    // Page 6 — Signature
    newPage(ctx);
    y = drawHeader(ctx, 6, totalPages) + 12;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('8. ', ctx.leftMargin, y);
    drawSignaturePage(ctx, y);

    // Pages 7-18 — General Terms
    for (var i = 7; i <= totalPages; i++) {
      newPage(ctx);
      drawGeneralTermsPage(ctx, i, totalPages);
    }
  }

  // ================================================================
  // ASME Proposal Generator
  // ================================================================
  function generateAsmeProposal(ctx) {
    var doc = ctx.doc;
    var data = ctx.data;
    var totalPages = 18;
    ctx._headerServiceTitle = 'ASME Certification Services';
    ctx._headerServiceDesc = 'ASME CERTIFICATION MARK \u2013\nCODE DESIGNATOR U, U2 & R STAMP\nFROM NBBI';
    ctx._appendixStartPage = 10;

    var subject = data.subject_line || 'ASME Certification Mark \u2013 Code Designator U, U2, & R Stamp from NBBI.';

    // Cert stamps list
    var stamps = [];
    if (data.asme_cert_u === 'true') stamps.push('U');
    if (data.asme_cert_u2 === 'true') stamps.push('U2');
    if (data.asme_cert_r === 'true') stamps.push('R');
    if (data.asme_cert_nbic === 'true') stamps.push('NBIC/NBBI');
    var stampText = stamps.length ? stamps.join(', ') : 'U2';

    // Page 1 — Cover
    drawCoverPage(ctx, 'ASME CERTIFICATION SERVICES', subject);

    // Page 2 — TOC
    newPage(ctx);
    var y = drawHeader(ctx, 2, totalPages, ctx._headerServiceTitle, ctx._headerServiceDesc) + 15;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('TABLE OF CONTENTS', ctx.pageWidth / 2, y, { align: 'center' });
    y += 15;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    [['1', 'INTRODUCTION', '3'], ['2', 'SCOPE OF WORK', '3-4'],
     ['3', 'CERTIFICATE TYPES & DEMONSTRATION ITEM', '5'],
     ['4', 'PRICING', '6'], ['5', 'TERMS OF PAYMENT', '7'],
     ['6', 'VALIDITY & SPECIAL CONDITIONS', '8'],
     ['7', 'IDENTIFICATION AND SIGNATURE', '9'],
     ['A', 'GENERAL TERMS AND CONDITIONS', '10-18']
    ].forEach(function (item) {
      doc.text(item[0], 30, y); doc.text(item[1], 45, y); doc.text(item[2], 170, y);
      y += 8;
    });

    // Page 3 — Introduction & Scope Start
    newPage(ctx);
    y = drawHeader(ctx, 3, totalPages, ctx._headerServiceTitle, ctx._headerServiceDesc) + 12;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('1. INTRODUCTION', ctx.leftMargin, y); y += 8;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');

    var introText = 'Prominent Team Consultancy LLC (PTC) has prepared this proposal document (Ref. ' + ctx.refNo + ', dated ' + ctx.displayDate + ') after receiving a request from ' + data.company_name + ' ' + data.branch + ', for ASME Certification Services including Code Designator ' + stampText + ' Stamp in ' + (data.client_location || 'Abu Dhabi, UAE') + '.';
    doc.splitTextToSize(introText, ctx.contentWidth).forEach(function (line) { doc.text(line, ctx.leftMargin, y); y += 5; });
    y += 3;
    doc.text('Prominent Team Consultancy LLC is an ADNOC Approved Company', ctx.leftMargin, y); y += 5;
    doc.text('& Accredited to: ISO 17020 by EIAC', ctx.leftMargin, y); y += 5;
    doc.text('Certifications: ISO 9001:2015, ISO 14001:2015 and ISO 45001:2018', ctx.leftMargin, y);

    y += 10;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('2. SCOPE OF WORK', ctx.leftMargin, y); y += 8;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text('The following services shall be provided for ASME ' + stampText + ' certification:', ctx.leftMargin, y);
    y += 7;

    y = drawScopeSection(ctx, y);

    // Page 4 — Scope continued (if needed — page already handled by overflow in drawScopeSection)

    // Page 5 — Certificate Types & Demo Item
    newPage(ctx);
    y = drawHeader(ctx, 5, totalPages, ctx._headerServiceTitle, ctx._headerServiceDesc) + 12;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('3. CERTIFICATE TYPES & DEMONSTRATION ITEM', ctx.leftMargin, y); y += 8;
    doc.setFontSize(9);

    doc.setFont('helvetica', 'bold');
    doc.text('ASME Certificate / Code Stamps Required:', ctx.leftMargin, y); y += 6;
    doc.setFont('helvetica', 'normal');
    stamps.forEach(function (s) {
      doc.text('\u2022 ' + s + ' Stamp', ctx.leftMargin + 5, y); y += 5;
    });

    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.text('Demonstration Item:', ctx.leftMargin, y); y += 6;
    doc.setFont('helvetica', 'normal');
    if (data.asme_demo_item_desc) {
      doc.splitTextToSize(data.asme_demo_item_desc, ctx.contentWidth).forEach(function (line) { doc.text(line, ctx.leftMargin, y); y += 5; });
    } else {
      doc.text('To be determined during pre-Joint Review preparation.', ctx.leftMargin, y); y += 5;
    }

    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.text('Joint Review Planning:', ctx.leftMargin, y); y += 6;
    doc.setFont('helvetica', 'normal');
    doc.text('\u2022 JR Visits (AIS + AI): ' + (data.asme_jr_visits || '1'), ctx.leftMargin + 5, y); y += 5;
    doc.text('\u2022 PJR Visits (AIS + AI): ' + (data.asme_pjr_visits || '1'), ctx.leftMargin + 5, y); y += 5;

    // Page 6 — Pricing
    newPage(ctx);
    y = drawHeader(ctx, 6, totalPages, ctx._headerServiceTitle, ctx._headerServiceDesc) + 12;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('4. PRICING', ctx.leftMargin, y); y += 8;
    doc.setFontSize(9);

    if (data.asme_unit_price) {
      doc.setFont('helvetica', 'normal');
      doc.text('Equipment Type: ' + (data.asme_equipment_type || 'N/A'), ctx.leftMargin, y); y += 5;
      doc.text('Stamp Type: ' + (data.asme_stamp_type || 'U2'), ctx.leftMargin, y); y += 5;
      doc.text('Size Category: ' + (data.asme_size_category || 'N/A'), ctx.leftMargin, y); y += 5;
      doc.text('Quantity Tier: ' + (data.asme_quantity || 'N/A'), ctx.leftMargin, y); y += 8;

      doc.setFont('helvetica', 'bold');
      doc.text('Unit Price: AED ' + Number(data.asme_unit_price).toLocaleString(), ctx.leftMargin, y); y += 6;
      doc.text('Price with VAT (5%): AED ' + Number(data.asme_price_with_vat).toLocaleString(), ctx.leftMargin, y); y += 8;
    } else {
      doc.setFont('helvetica', 'normal');
      doc.text('Pricing to be determined based on vessel specifications. Please refer to the attached price matrix.', ctx.leftMargin, y); y += 8;
    }

    // Pricing notes
    doc.setFont('helvetica', 'bold');
    doc.text('Notes:', ctx.leftMargin, y); y += 6;
    doc.setFont('helvetica', 'normal');
    if (global.PricingData && global.PricingData.ASME.notes) {
      global.PricingData.ASME.notes.forEach(function (note, idx) {
        var noteText = (idx + 1) + '. ' + note;
        doc.splitTextToSize(noteText, ctx.contentWidth - 5).forEach(function (line) {
          doc.text(line, ctx.leftMargin + 2, y); y += 5;
        });
      });
    }

    // Page 7 — Payment Terms
    newPage(ctx);
    y = drawHeader(ctx, 7, totalPages, ctx._headerServiceTitle, ctx._headerServiceDesc) + 12;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('5. TERMS OF PAYMENT', ctx.leftMargin, y); y += 7;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');

    var payTimeline = data.payment_timeline || '30';
    if (data.payment_milestones) {
      doc.text('Payment Milestones: ' + data.payment_milestones, ctx.leftMargin, y); y += 6;
    }
    var asmePayTexts = [
      'Invoices shall be raised at agreed milestones. All invoices will be supported with timesheets and applicable documentation.',
      'Payment terms are ' + payTimeline + ' days from the date of invoice, unless otherwise agreed in writing between PTC LLC and ' + data.company_name + '.',
      'All payments shall be made in AED by bank transfer to the bank account indicated on the invoice.'
    ];
    asmePayTexts.forEach(function (par) {
      doc.splitTextToSize(par, ctx.contentWidth).forEach(function (line) { doc.text(line, ctx.leftMargin, y); y += 5; });
      y += 2;
    });
    if (data.lpo_required === 'true') {
      y += 2;
      doc.text('\u2022 Local Purchase Order (LPO) is required before commencement of work.', ctx.leftMargin + 2, y);
      y += 6;
    }

    // Page 8 — Validity & Special Conditions
    newPage(ctx);
    y = drawHeader(ctx, 8, totalPages, ctx._headerServiceTitle, ctx._headerServiceDesc) + 12;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('6. VALIDITY OF THIS PROPOSAL', ctx.leftMargin, y); y += 7;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    var validityText = 'This proposal is valid for ' + (data.validity_period || 'one year from date of issue') + '. After this period, PTC LLC reserves the right to review and revise the proposal.';
    doc.splitTextToSize(validityText, ctx.contentWidth).forEach(function (line) { doc.text(line, ctx.leftMargin, y); y += 5; });

    y += 7;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('SPECIAL CONDITIONS', ctx.leftMargin, y); y += 7;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    ['\u2022 This proposal is based on the understanding that all required facilities, access, utilities and safety arrangements are provided by ' + data.company_name + '.',
     '\u2022 All work will be carried out in accordance with ASME/NBIC codes and applicable HSE regulations.',
     '\u2022 Any delays or interruptions not attributable to PTC LLC may be chargeable at applicable standby rates.',
     '\u2022 The services are subject to PTC LLC\'s standard General Terms and Conditions of Service (Appendix A).'
    ].forEach(function (item) {
      doc.splitTextToSize(item, ctx.contentWidth).forEach(function (line) { doc.text(line, ctx.leftMargin, y); y += 5; });
    });

    // Page 9 — Signature
    newPage(ctx);
    y = drawHeader(ctx, 9, totalPages, ctx._headerServiceTitle, ctx._headerServiceDesc) + 12;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('7. ', ctx.leftMargin, y);
    drawSignaturePage(ctx, y);

    // Pages 10-18 — General Terms
    for (var i = 10; i <= totalPages; i++) {
      newPage(ctx);
      drawGeneralTermsPage(ctx, i, totalPages);
    }
  }

  global.ProposalGenerator = {
    generatePdf: generatePdf,
    normalizeData: normalizeData,
    formatDate: formatDate,
    formatDateShort: formatDateShort
  };
})(window);
