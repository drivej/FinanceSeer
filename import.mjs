import fs from 'fs';
import Papa from 'papaparse';

// Create a readable stream
const fileStream = fs.createReadStream('raw/mod_iv_data.csv', 'utf8');

// Parse the stream
Papa.parse(fileStream, {
  header: true,
  dynamicTyping: true,
  skipEmptyLines: true,
  complete: (results) => {
    console.log('Parsing Complete:', results.data);

    const rows = results.data.filter((r) => r?.tenant_rebate_base_yr_tax).map((row) => {
      // Convert the row object to a JSON string
      const jsonString = JSON.stringify(row);

      return {
        date: `${row.mod_iv_year}-01-01`,
        amount: row?.tenant_rebate_base_yr_tax,
        tempo: 'yearly'
      };
    });

    console.log(JSON.stringify(rows, null, 2));
  },
  error: (error) => {
    console.error('Error:', error.message);
  }
});
