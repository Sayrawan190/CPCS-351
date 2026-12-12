import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartContainer } from '../../components/surfaces';
import { decimal } from './data';

const chartMargin = { top: 12, right: 20, bottom: 12, left: 4 };
const chartTip = {
  background: 'var(--surface-raised)',
  borderColor: 'var(--border-strong)',
  color: 'var(--ink)',
};
const tipItem = { color: 'var(--ink)', padding: 0 };
const axis = { stroke: 'var(--border-strong)' };
const ticks = [0, 0.25, 0.5, 0.75, 1];

export function CurveChart({
  title,
  description,
  data,
  xLabel,
  yLabel,
  step = false,
}: {
  title: string;
  description: string;
  data: { x: number; y: number }[];
  xLabel: string;
  yLabel: string;
  step?: boolean;
}) {
  return (
    <ChartContainer title={title} description={description}>
      <div className="plot" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ ...chartMargin, bottom: 29 }}
            accessibilityLayer
          >
            <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
            <XAxis
              type="number"
              dataKey="x"
              domain={[0, 1]}
              ticks={ticks}
              axisLine={axis}
              tickLine={axis}
              label={{ value: xLabel, position: 'insideBottom', offset: -13 }}
            />
            <YAxis
              type="number"
              domain={[0, 1]}
              ticks={ticks}
              width={46}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={chartTip}
              itemStyle={tipItem}
              cursor={{ stroke: 'var(--border-strong)' }}
              labelFormatter={(value) => xLabel + ' ' + decimal(Number(value))}
              formatter={(value) => [decimal(Number(value)), yLabel]}
            />
            <Line
              type={step ? 'stepAfter' : 'linear'}
              dataKey="y"
              stroke="var(--chart-2)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0, fill: 'var(--chart-2)' }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="ui-muted axis-caption">
        {yLabel} / {xLabel}
      </p>
    </ChartContainer>
  );
}

export function StudyBars({
  title,
  description,
  data,
  series,
  horizontal = false,
  height,
}: {
  title: string;
  description: string;
  data: Array<Record<string, string | number>>;
  series: { key: string; label: string; color: string }[];
  horizontal?: boolean;
  height?: number;
}) {
  return (
    <ChartContainer title={title} description={description}>
      <div
        className="plot"
        dir="ltr"
        style={height ? { blockSize: height } : undefined}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={chartMargin}
            layout={horizontal ? 'vertical' : 'horizontal'}
            accessibilityLayer
          >
            <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
            {horizontal ? (
              <>
                <XAxis
                  type="number"
                  domain={[0, 'auto']}
                  tickFormatter={(value) => decimal(Number(value), 2)}
                />
                <YAxis
                  dataKey="label"
                  type="category"
                  tickLine={false}
                  width={112}
                  tick={{ fontSize: 11 }}
                />
              </>
            ) : (
              <>
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  tick={{ fontSize: 11 }}
                  interval={0}
                />
                <YAxis domain={[0, 1]} ticks={ticks} width={46} />
              </>
            )}
            <Tooltip
              contentStyle={chartTip}
              itemStyle={tipItem}
              cursor={{ fill: 'var(--chart-cursor)' }}
              formatter={(value, name) => [
                decimal(Number(value)),
                String(name),
              ]}
            />
            {series.map(({ key, label, color }) => (
              <Bar
                key={key}
                name={label}
                dataKey={key}
                fill={color}
                maxBarSize={40}
                radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      {series.length > 1 && (
        <ul className="plot-legend">
          {series.map(({ label, color }) => (
            <li key={label}>
              <span style={{ backgroundColor: color }} aria-hidden="true" />
              {label}
            </li>
          ))}
        </ul>
      )}
    </ChartContainer>
  );
}
