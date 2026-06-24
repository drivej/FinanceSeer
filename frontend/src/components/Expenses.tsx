import React, { useMemo, useState, type ChangeEvent } from 'react';
import { Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import slugify from 'slugify';
import expenses_data_raw from '../../../data/expenses.json';

interface ExpenseEntry {
  date: string;
  amount: number;
  count?: number;
  [key: string]: unknown;
}

interface ExpenseCategory {
  id: number;
  name: string;
  slug: string;
  entries: ExpenseEntry[];
  [key: string]: unknown;
}

interface ChartDataPoint {
  year: string;
  //   historical: number | null;
  //   projection: number | null;
  [key: string]: unknown;
}

interface Timeframe {
  startDate: string;
  endDate: string;
}

const expenses_data = (expenses_data_raw as unknown as ExpenseCategory[]).map((expense) => ({
  ...expense,
  slug: slugify(expense.name.toString(), '_')
}));

// 1. Create a reusable, localized USD currency formatter
const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0 // Cleans up the chart layout by hiding cents ($1,000 instead of $1,000.00)
});

const buildEmptyChartData = (timeframe: Timeframe): ChartDataPoint[] => {
  const startYear = new Date(timeframe.startDate).getFullYear();
  const endYear = new Date(timeframe.endDate).getFullYear();
  // get yearly totals based on the timeframe given
  // 1. create an empty map to hold yearly totals based on timeframe
  const yearlyTotals: ChartDataPoint[] = [];

  // clone startYear
  const currentDate = new Date(startYear, 0, 1);
  while (currentDate.getFullYear() <= endYear) {
    yearlyTotals.push({
      year: currentDate.getFullYear().toString(),
    });
    currentDate.setFullYear(currentDate.getFullYear() + 1);
  }
  return yearlyTotals;
};

// const processData = (targetExpense: ExpenseCategory, projectionEndYear: number | string): ChartDataPoint[] => {
//   const entries: ExpenseEntry[] = targetExpense.entries;
//   if (entries.length === 0) return [];

//   const yearlyTotals: Record<number, number> = {};
//   entries.forEach((entry) => {
//     const year = new Date(entry.date).getFullYear();
//     yearlyTotals[year] = (yearlyTotals[year] || 0) + entry.amount;
//   });

//   const years: number[] = Object.keys(yearlyTotals)
//     .map(Number)
//     .sort((a, b) => a - b);

//   const processedData: ChartDataPoint[] = years.map((year) => ({
//     year: year.toString(),
//     historical: yearlyTotals[year],
//     projection: null
//   }));

//   const firstYearAmount = yearlyTotals[years[0]];
//   const lastYear = years[years.length - 1];
//   const lastYearAmount = yearlyTotals[lastYear];
//   const totalYearsElapsed = years.length - 1;

//   let annualGrowthAmount = firstYearAmount * 0.05;
//   if (totalYearsElapsed > 0) {
//     annualGrowthAmount = (lastYearAmount - firstYearAmount) / totalYearsElapsed;
//   }

//   if (processedData.length > 0) {
//     processedData[processedData.length - 1].projection = lastYearAmount;
//   }

//   const targetYearNum = typeof projectionEndYear === 'string' ? parseInt(projectionEndYear, 10) : projectionEndYear;
//   let currentProjectionValue = lastYearAmount;
//   let currentYear = lastYear;

//   if (!isNaN(targetYearNum) && targetYearNum > lastYear) {
//     while (currentYear < targetYearNum) {
//       currentYear += 1;
//       currentProjectionValue += annualGrowthAmount;

//       processedData.push({
//         year: currentYear.toString(),
//         historical: null,
//         projection: Math.round(currentProjectionValue)
//       });
//     }
//   }

//   return processedData;
// };

const processData = (targetExpense: ExpenseCategory, chartData: ChartDataPoint[]): ChartDataPoint[] => {
  const projectionEndYear = chartData[chartData.length - 1].year;
  const entries: ExpenseEntry[] = targetExpense.entries;
  if (entries.length === 0) return [];

  const yearlyTotals: Record<number, number> = {};
  entries.forEach((entry) => {
    const year = new Date(entry.date).getFullYear();
    yearlyTotals[year] = (yearlyTotals[year] || 0) + (entry.amount * (entry.count || 1));
  });

  const years: number[] = Object.keys(yearlyTotals)
    .map(Number)
    .sort((a, b) => a - b);

  const processedData: ChartDataPoint[] = years.map((year) => ({
    year: year.toString(),
    historical: yearlyTotals[year],
    projection: null
  }));

  const firstYearAmount = yearlyTotals[years[0]];
  const lastYear = years[years.length - 1];
  const lastYearAmount = yearlyTotals[lastYear];
  const totalYearsElapsed = years.length - 1;

  let annualGrowthAmount = firstYearAmount * 0.05;
  if (totalYearsElapsed > 0) {
    annualGrowthAmount = (lastYearAmount - firstYearAmount) / totalYearsElapsed;
  }

  if (processedData.length > 0) {
    processedData[processedData.length - 1].projection = lastYearAmount;
  }

  const targetYearNum = typeof projectionEndYear === 'string' ? parseInt(projectionEndYear, 10) : projectionEndYear;
  let currentProjectionValue = lastYearAmount;
  let currentYear = lastYear;

  if (!isNaN(targetYearNum) && targetYearNum > lastYear) {
    while (currentYear < targetYearNum) {
      currentYear += 1;
      currentProjectionValue += annualGrowthAmount;

      processedData.push({
        year: currentYear.toString(),
        [targetExpense.slug]: Math.round(currentProjectionValue),
        [targetExpense.slug + '_projection']: Math.round(currentProjectionValue)
      });
    }
  }
  // put data into chartData array
  processedData.forEach((dataPoint) => {
    const existingDataPoint = chartData.find((d) => d.year === dataPoint.year);
    if (existingDataPoint) {
      Object.assign(existingDataPoint, dataPoint);
    }
  });

  return chartData;
};

export const Expenses: React.FC = () => {
  const currentCalendarYear: number = new Date().getFullYear();
  const [projectionEndYear, setProjectionEndYear] = useState<number | string>(currentCalendarYear + 10);
  
  const chartDataRaw = useMemo(() => {
    const raw = buildEmptyChartData({ startDate: '2010-01-01', endDate: `${projectionEndYear}-12-31` });

    expenses_data.forEach((expense) => processData(expense, raw));

    // const targetExpense = expenses_data.find((e) => e.id === 4) || { id: 4, name: '', slug: '', entries: [] };
    // processData(targetExpense, raw);

    // const targetExpense2 = expenses_data.find((e) => e.id === 2) || { id: 4, name: '', slug: '', entries: [] };
    // processData(targetExpense2, raw);

    return raw;
  }, [projectionEndYear]);

//   const chartData = useMemo<ChartDataPoint[]>(() => {
//     const targetExpense = expenses_data.find((e) => e.id === 4) || { id: 4, name: '', slug: '', entries: [] };
//     return targetExpense ? processData(targetExpense, chartDataRaw) : [];
//   }, [chartDataRaw]);

//   const chartData2 = useMemo<ChartDataPoint[]>(() => {
//     const targetExpense = expenses_data.find((e) => e.id === 2) || { id: 4, name: '', slug: '', entries: [] };
//     return targetExpense ? processData(targetExpense, chartDataRaw) : [];
//   }, [chartDataRaw]);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const value = e.target.value;
    setProjectionEndYear(value === '' ? '' : Number(value));
  };

  return (
    <div className='expenses' style={{ width: '100%', height: '90vh', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
        <h2 style={{ margin: 0 }}>Expense Projections</h2>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <label htmlFor='end-year-input' style={{ fontSize: '14px', fontWeight: 'bold' }}>
            Project Until:
          </label>
          <input
            id='end-year-input'
            type='number'
            value={projectionEndYear}
            min={currentCalendarYear}
            max={2050}
            onChange={handleInputChange}
            style={{
              width: '80px',
              padding: '6px',
              fontSize: '14px',
              borderRadius: '4px',
              border: '1px solid #ccc'
            }}
          />
        </div>
      </div>

      <ResponsiveContainer width='100%' height='100%'>
        <LineChart data={chartDataRaw} margin={{ left: 15, right: 5 }}>
          <XAxis dataKey='year' />

          {/* 2. Format Y-Axis numbers into currency strings */}
          <YAxis tickFormatter={(value: number) => currencyFormatter.format(value)} />

          {/* 3. Format the popup hover text values into currency strings */}
          <Tooltip
            formatter={(value: unknown) => {
              // 1. Guard check to make sure value is present and numeric
              if (value === undefined || value === null || isNaN(Number(value))) {
                return ['', ''];
              }
              // 2. Return the formatted value alongside an empty string to omit custom data names
              return [currencyFormatter.format(Number(value)), ''];
            }}
          />

          <Legend />
          {expenses_data.map((exp) => {
            return <Line name={exp.name} type='monotone' dataKey={exp.slug} stroke='#8884d8' strokeWidth={2} />
          })}
          {expenses_data.map((exp) => {
            return <Line name={exp.name + ' Projection'} type='monotone' dataKey={exp.slug + '_projection'} stroke='#82ca9d' strokeWidth={2} strokeDasharray='5 5' />
          })}
          {/* <Line name='Historical' type='monotone' dataKey='historical' stroke='#8884d8' strokeWidth={2} /> */}
          {/* <Line name='Projection' type='monotone' dataKey='projection' stroke='#82ca9d' strokeWidth={2} strokeDasharray='5 5' /> */}
        </LineChart>

        {/* <LineChart data={chartData2} margin={{ left: 15, right: 5 }}>
          <XAxis dataKey='year' />


          <YAxis tickFormatter={(value: number) => currencyFormatter.format(value)} />


          <Tooltip
            formatter={(value: unknown) => {
              // 1. Guard check to make sure value is present and numeric
              if (value === undefined || value === null || isNaN(Number(value))) {
                return ['', ''];
              }
              return [JSON.stringify(value), ''];
              // 2. Return the formatted value alongside an empty string to omit custom data names
              return [currencyFormatter.format(Number(value)), ''];
            }}
          />

          <Legend />
          <Line name='Historical' type='monotone' dataKey='historical' stroke='#8884d8' strokeWidth={2} />
          <Line name='Projection' type='monotone' dataKey='projection' stroke='#82ca9d' strokeWidth={2} strokeDasharray='5 5' />
        </LineChart> */}
      </ResponsiveContainer>
      <pre>{JSON.stringify(chartDataRaw, null, 2)}</pre>
    </div>
  );
};
