# Donut/Radial Chart Implementation Guide

## Overview
Found **ApexCharts donut chart implementations** in the nextjs template. These can be adapted for Metronic-style concentric rings showing security severity levels.

---

## 📍 File Locations Found

### 1. **Contributions Component** (Simple Donut Chart)
**File:** `nextjs/app/(protected)/public-profile/profiles/default/components/contributions.tsx`

**Description:** Basic donut chart with 5 categories (ERP, HRM, DMS, CRM, DAM)

**Key Features:**
- Single series data
- Custom colors
- Legend positioned with offsets
- Stroke between segments
- Responsive design

---

### 2. **Access Distribution Chart** (Donut with Detailed Sizing)
**File:** `nextjs/app/(protected)/components/demo1/light-sidebar/components/access-distribution-chart.tsx`

**Description:** Access permission distribution with 4 categories shown as concentric donut

**Key Features:**
- Customizable donut hole size (75%)
- Percentage formatting in labels
- White divider strokes between segments
- Responsive with legend positioning
- Color-coded by permission type

---

## 📊 Code Implementation Examples

### Example 1: Basic Donut Chart (Contributions)
```tsx
'use client';

import { ApexOptions } from 'apexcharts';
import ApexChart from 'react-apexcharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const Contributions = ({ title }: IContributionsProps) => {
  const data: number[] = [44, 55, 41, 17, 15];
  const labels: string[] = ['ERP', 'HRM', 'DMS', 'CRM', 'DAM'];
  const colors: string[] = [
    'var(--color-blue-500)',
    'var(--color-red-500)',
    'var(--color-green-500)',
    'var(--color-violet-700)',
    'var(--color-orange-300)',
  ];

  const options: ApexOptions = {
    series: data,
    labels: labels,
    colors: colors,
    fill: {
      colors: colors,
    },
    chart: {
      type: 'donut',
    },
    stroke: {
      show: true,
      width: 2,
    },
    dataLabels: {
      enabled: false,
    },
    plotOptions: {
      pie: {
        expandOnClick: false,
      },
    },
    legend: {
      offsetY: -10,
      offsetX: -10,
      fontSize: '13px',
      fontWeight: '500',
      itemMargin: {
        vertical: 1,
      },
      labels: {
        colors: 'var(--gray-700)',
        useSeriesColors: false,
      },
    },
    responsive: [
      {
        breakpoint: 480,
        options: {
          chart: {
            width: 200,
          },
          legend: {
            position: 'bottom',
          },
        },
      },
    ],
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex justify-center items-center px-3 py-1">
        <ApexChart
          id="contributions_chart"
          options={options}
          series={options.series}
          type="donut"
          width="100%"
          height="178.7"
        />
      </CardContent>
    </Card>
  );
};

export { Contributions };
```

---

### Example 2: Donut with Sized Hole (Access Distribution)
```tsx
'use client';

import { ApexOptions } from 'apexcharts';
import ApexChart from 'react-apexcharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface AccessDistributionChartProps {
  data?: {
    label: string;
    value: number;
  }[];
}

export function AccessDistributionChart({
  data = [
    { label: 'Lectura', value: 45 },
    { label: 'Escritura', value: 30 },
    { label: 'Ejecución', value: 15 },
    { label: 'Administración', value: 10 },
  ],
}: AccessDistributionChartProps) {
  const options: ApexOptions = {
    labels: data.map(d => d.label),
    colors: ['#3B82F6', '#10B981', '#F59E0B', '#EF4444'],
    plotOptions: {
      pie: {
        donut: {
          size: '75%',  // ← Controls inner hole size
        },
      },
    },
    dataLabels: {
      enabled: true,
      formatter: function(val: string | number) {
        return Math.round(Number(val)) + '%';
      },
      style: {
        colors: ['#fff'],
      },
    },
    stroke: {
      colors: ['#fff'],
      width: 2,
    },
    responsive: [
      {
        breakpoint: 480,
        options: {
          chart: {
            height: 280,
          },
          legend: {
            position: 'bottom',
          },
        },
      },
    ],
    legend: {
      position: 'bottom',
      fontSize: '13px',
      fontFamily: 'inherit',
    },
  };

  const series = data.map(d => d.value);

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg">Distribución de Accesos</CardTitle>
        <p className="text-xs text-muted-foreground mt-1">Por tipo de permiso</p>
      </CardHeader>
      <CardContent>
        <ApexChart
          options={options}
          series={series}
          type="donut"
          height={300}
        />
      </CardContent>
    </Card>
  );
}
```

---

## 🔧 For Security Dashboard - Severity Levels Implementation

### Recommended Approach: Multiple Concentric Rings

For a Metronic-style security dashboard with severity levels as concentric rings:

```tsx
'use client';

import { ApexOptions } from 'apexcharts';
import ApexChart from 'react-apexcharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface SeverityDonutProps {
  data?: {
    label: string;
    value: number;
    color: string;
  }[];
}

export function SecuritySeverityDonut({
  data = [
    { label: 'Critical', value: 12, color: '#DC2626' },    // Red
    { label: 'High', value: 28, color: '#EA580C' },         // Orange
    { label: 'Medium', value: 45, color: '#EAB308' },       // Yellow
    { label: 'Low', value: 75, color: '#22C55E' },          // Green
  ],
}: SeverityDonutProps) {
  const options: ApexOptions = {
    series: data.map(d => d.value),
    labels: data.map(d => d.label),
    colors: data.map(d => d.color),
    chart: {
      type: 'donut',
      fontFamily: 'inherit',
    },
    stroke: {
      show: true,
      width: 2,
      colors: ['#fff'],  // White divider between segments
    },
    plotOptions: {
      pie: {
        donut: {
          size: '65%',  // Adjust to control ring thickness
          labels: {
            show: true,
            name: {
              show: true,
              fontSize: '14px',
              fontWeight: 500,
            },
            value: {
              show: true,
              fontSize: '12px',
              fontWeight: 400,
            },
            total: {
              show: true,
              label: 'Total Threats',
              fontSize: '13px',
              formatter: () => {
                const total = data.reduce((sum, d) => sum + d.value, 0);
                return total.toString();
              },
            },
          },
        },
      },
    },
    dataLabels: {
      enabled: false,
    },
    legend: {
      position: 'bottom',
      fontSize: '12px',
      fontWeight: 500,
      itemMargin: {
        horizontal: 15,
        vertical: 5,
      },
      labels: {
        colors: 'var(--muted-foreground)',
      },
    },
    responsive: [
      {
        breakpoint: 480,
        options: {
          legend: {
            position: 'bottom',
            fontSize: '11px',
          },
        },
      },
    ],
  };

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-base">Severity Distribution</CardTitle>
        <p className="text-xs text-muted-foreground mt-1">
          Security alerts by severity level
        </p>
      </CardHeader>
      <CardContent>
        <ApexChart
          options={options}
          series={options.series}
          type="donut"
          height={320}
        />
      </CardContent>
    </Card>
  );
}
```

---

## 📦 Key ApexCharts Donut Options

| Option | Description | Example |
|--------|-------------|---------|
| `plotOptions.pie.donut.size` | Inner hole size (% of chart) | `'65%'` - creates thicker ring |
| `plotOptions.pie.expandOnClick` | Allow expand on segment click | `false` - keeps static |
| `stroke.width` | Border width between segments | `2` - visible separator |
| `stroke.colors` | Border color | `['#fff']` - white divider |
| `dataLabels.enabled` | Show percentage labels | `true/false` |
| `plotOptions.pie.donut.labels.total.show` | Show center total | `true` |
| `legend.position` | Legend placement | `'bottom', 'top', 'left', 'right'` |

---

## 🎨 CSS Integration

Both charts use the project's CSS variables:

```css
/* From nextjs/css/components/apexcharts.css */
.apexcharts-legend {
  gap: calc(var(--spacing) * 2);
  flex-direction: column;
  display: flex;
}

.apexcharts-legend .apexcharts-legend-series {
  gap: calc(var(--spacing) * 1);
  align-items: center;
  display: flex;
}

.apexcharts-legend .apexcharts-legend-series .apexcharts-legend-text {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--muted-foreground);
}
```

---

## 📋 Installation Requirements

Already included in the nextjs template:
- ✅ `apexcharts` - Chart library
- ✅ `react-apexcharts` - React wrapper
- ✅ Shadcn/ui `Card` component
- ✅ CSS variables configured

---

## 🚀 Usage in Security Dashboard

```tsx
// In your security dashboard page
import { SecuritySeverityDonut } from '@/components/security/severity-donut';

export function SecurityDashboard() {
  const severityData = [
    { label: 'Critical', value: 5, color: '#DC2626' },
    { label: 'High', value: 12, color: '#EA580C' },
    { label: 'Medium', value: 28, color: '#EAB308' },
    { label: 'Low', value: 45, color: '#22C55E' },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <SecuritySeverityDonut data={severityData} />
      {/* Other dashboard components */}
    </div>
  );
}
```

---

## ✨ Advantages

1. **Visual Clarity**: Concentric rings make severity distribution instantly visible
2. **Responsive**: Built-in responsive breakpoints
3. **Customizable**: Easy to change colors, sizes, and labels
4. **Integrated**: Uses existing design system (CSS variables, Card component)
5. **Accessible**: Includes legends and data labels
6. **Mobile-Friendly**: Responsive legend positioning

---

## 📝 Notes

- ApexCharts `donut` type is the same as `pie` with a hole
- Multiple series would require separate donut charts (ApexCharts limitation)
- For true "concentric rings" with multiple data sets, consider Recharts `PieChart` with multiple layers or D3.js
- Current implementation shows single series per chart (recommended approach)
