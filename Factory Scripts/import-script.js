const XLSX = require('xlsx');
const axios = require('axios');
const path = require('path');

// Configuration
const CONFIG = {
  apiUrl: 'http://localhost:3000/api/logs',
  excelFilePath: './data.xlsx', // Update this path to your Excel file
  authToken: 'YOUR_AUTH_TOKEN_HERE', // Update with your actual token
  batchSize: 50, // Process in batches to avoid overwhelming the server
  delayBetweenBatches: 1000, // 1 second delay between batches
};

// Map Excel columns to API fields
function mapExcelRowToLog(row) {
  // Normalize situation field (handle typo "Bending" -> "Pending")
  let situation = row['Sitiuation'] || row['Situation'];
  if (situation) {
    situation = situation.trim();
    if (situation.toLowerCase() === 'bending') {
      situation = 'Pending';
    }
    // Ensure it matches enum values
    if (!['Pending', 'Hold', 'Released', 'Repending'].includes(situation)) {
      situation = 'Pending'; // Default value
    }
  }

  // Normalize destination
  let destination = row['Destination'];
  if (destination) {
    destination = destination.toLowerCase().trim();
    if (!['local', 'export'].includes(destination)) {
      destination = undefined; // Let it be undefined if invalid
    }
  }

  return {
    rfqNo: row['RFQ No.']?.toString().trim() || undefined,
    salesMan: row['Sales Man']?.toString().trim() || undefined,
    noOfItems: row['No. of Items'] ? parseInt(row['No. of Items']) : undefined,
    customerName: row['Customer Name']?.toString().trim() || undefined,
    maker: row['Maker']?.toString().trim() || undefined,
    checker: row['Checker']?.toString().trim() || undefined,
    destination: destination,
    country: row['Country']?.toString().trim() || undefined,
    receivedDate: parseExcelDate(row['Received Date']),
    holdDate: parseExcelDate(row['Hold Date']),
    receivedHoldDate: parseExcelDate(row['Received Hold Date']),
    releaseDate: parseExcelDate(row['Release Date']),
    situation: situation || 'Pending',
    notes: row['Delay']?.toString().trim() || undefined,
  };
}

// Parse Excel date (handles both Excel serial dates and string dates)
// Returns date in UTC at midnight to avoid timezone shifts
function parseExcelDate(dateValue) {
  if (!dateValue) return undefined;

  let date;

  // If it's already a Date object
  if (dateValue instanceof Date) {
    date = dateValue;
  }
  // If it's an Excel serial number
  else if (typeof dateValue === 'number') {
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    date = new Date(excelEpoch.getTime() + dateValue * 86400000);
  }
  // If it's a string, try to parse it
  else if (typeof dateValue === 'string') {
    date = new Date(dateValue);
    if (isNaN(date.getTime())) {
      return undefined;
    }
  }
  else {
    return undefined;
  }

  // Create UTC date at midnight to avoid timezone conversion issues
  const utcDate = new Date(Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    0, 0, 0, 0
  ));

  return utcDate.toISOString();
}

// Read Excel file
function readExcelFile(filePath) {
  console.log(`Reading Excel file: ${filePath}`);
  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet);
  console.log(`Found ${data.length} rows in Excel file`);
  return data;
}

// Post data to API
async function postLog(logData, index) {
  try {
    const response = await axios.post(CONFIG.apiUrl, logData, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CONFIG.authToken}`,
      },
    });
    return { success: true, index, data: response.data };
  } catch (error) {
    return {
      success: false,
      index,
      error: error.response?.data || error.message,
      logData,
    };
  }
}

// Process in batches with delay
async function processBatch(logs, startIndex) {
  const batch = logs.slice(startIndex, startIndex + CONFIG.batchSize);
  const promises = batch.map((log, i) => postLog(log, startIndex + i));
  return await Promise.all(promises);
}

// Delay helper
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Main execution
async function main() {
  try {
    console.log('Starting import process...\n');

    // Read Excel file
    const excelData = readExcelFile(CONFIG.excelFilePath);

    // Map to log objects
    const logs = excelData.map(mapExcelRowToLog);

    // Since no fields are required in the schema, process all rows
    const validLogs = logs.filter((log, index) => {
      // Only skip completely empty rows
      const hasAnyData = Object.values(log).some(value => 
        value !== undefined && value !== null && value !== ''
      );
      
      if (!hasAnyData) {
        console.warn(`Skipping completely empty row ${index + 2}`);
      }
      
      return hasAnyData;
    });

    console.log(`\nProcessing ${validLogs.length} logs out of ${logs.length} total rows...\n`);

    // Process in batches
    const results = {
      successful: [],
      failed: [],
    };

    for (let i = 0; i < validLogs.length; i += CONFIG.batchSize) {
      const batchNumber = Math.floor(i / CONFIG.batchSize) + 1;
      const totalBatches = Math.ceil(validLogs.length / CONFIG.batchSize);
      
      console.log(`Processing batch ${batchNumber}/${totalBatches}...`);

      const batchResults = await processBatch(validLogs, i);

      batchResults.forEach(result => {
        if (result.success) {
          results.successful.push(result);
        } else {
          results.failed.push(result);
        }
      });

      console.log(`Batch ${batchNumber} completed. Success: ${batchResults.filter(r => r.success).length}, Failed: ${batchResults.filter(r => !r.success).length}`);

      // Delay between batches (except for the last one)
      if (i + CONFIG.batchSize < validLogs.length) {
        await delay(CONFIG.delayBetweenBatches);
      }
    }

    // Summary
    console.log('\n' + '='.repeat(50));
    console.log('IMPORT SUMMARY');
    console.log('='.repeat(50));
    console.log(`Total rows in Excel: ${excelData.length}`);
    console.log(`Valid rows processed: ${validLogs.length}`);
    console.log(`Successfully imported: ${results.successful.length}`);
    console.log(`Failed: ${results.failed.length}`);

    // Show failed entries
    if (results.failed.length > 0) {
      console.log('\nFailed entries:');
      results.failed.forEach(({ index, error, logData }) => {
        console.log(`\nRow ${index + 1}:`);
        console.log(`RFQ: ${logData.rfqNo}`);
        console.log(`Error: ${JSON.stringify(error)}`);
      });

      // Save failed entries to file
      const fs = require('fs');
      fs.writeFileSync(
        'failed-imports.json',
        JSON.stringify(results.failed, null, 2)
      );
      console.log('\nFailed entries saved to failed-imports.json');
    }

    console.log('\nImport process completed!');
  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  }
}

// Run the script
main();