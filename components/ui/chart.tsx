"use client"

import * as React from "react"
import * as RechartsPrimitive from "recharts"
import { Box, Typography, type BoxProps } from "@mui/material"

// Format: { THEME_NAME: CSS_SELECTOR }
const THEMES = { light: "", dark: ".dark" } as const

export type ChartConfig = {
  [k in string]: {
    label?: React.ReactNode
    icon?: React.ComponentType
  } & (
    | { color?: string; theme?: never }
    | { color?: never; theme: Record<keyof typeof THEMES, string> }
  )
}

type ChartContextProps = {
  config: ChartConfig
}

const ChartContext = React.createContext<ChartContextProps | null>(null)

function useChart() {
  const context = React.useContext(ChartContext)

  if (!context) {
    throw new Error("useChart must be used within a <ChartContainer />")
  }

  return context
}

function ChartContainer({
  id,
  className,
  children,
  config,
  sx,
  ...props
}: Omit<BoxProps, 'children'> & {
  config: ChartConfig
  children: React.ComponentProps<
    typeof RechartsPrimitive.ResponsiveContainer
  >["children"]
}) {
  const uniqueId = React.useId()
  const chartId = `chart-${id || uniqueId.replace(/:/g, "")}`

  return (
    <ChartContext.Provider value={{ config }}>
      <Box
        data-slot="chart"
        data-chart={chartId}
        className={className}
        sx={{
          display: 'flex',
          aspectRatio: '16/9',
          justifyContent: 'center',
          fontSize: '0.75rem',
          // Recharts-specific styling
          '& .recharts-cartesian-axis-tick text': {
            fill: 'text.secondary',
          },
          '& .recharts-cartesian-grid line[stroke="#ccc"]': {
            stroke: 'divider',
            strokeOpacity: 0.5,
          },
          '& .recharts-curve.recharts-tooltip-cursor': {
            stroke: 'divider',
          },
          '& .recharts-polar-grid [stroke="#ccc"]': {
            stroke: 'divider',
          },
          '& .recharts-radial-bar-background-sector': {
            fill: 'action.hover',
          },
          '& .recharts-rectangle.recharts-tooltip-cursor': {
            fill: 'action.hover',
          },
          '& .recharts-reference-line [stroke="#ccc"]': {
            stroke: 'divider',
          },
          '& .recharts-dot[stroke="#fff"]': {
            stroke: 'transparent',
          },
          '& .recharts-layer': {
            outline: 'none',
          },
          '& .recharts-sector': {
            outline: 'none',
          },
          '& .recharts-sector[stroke="#fff"]': {
            stroke: 'transparent',
          },
          '& .recharts-surface': {
            outline: 'none',
          },
          ...sx,
        }}
        {...props}
      >
        <ChartStyle id={chartId} config={config} />
        <RechartsPrimitive.ResponsiveContainer>
          {children}
        </RechartsPrimitive.ResponsiveContainer>
      </Box>
    </ChartContext.Provider>
  )
}

const ChartStyle = ({ id, config }: { id: string; config: ChartConfig }) => {
  const colorConfig = Object.entries(config).filter(
    ([, config]) => config.theme || config.color
  )

  if (!colorConfig.length) {
    return null
  }

  return (
    <style
      dangerouslySetInnerHTML={{
        __html: Object.entries(THEMES)
          .map(
            ([theme, prefix]) => `
${prefix} [data-chart=${id}] {
${colorConfig
  .map(([key, itemConfig]) => {
    const color =
      itemConfig.theme?.[theme as keyof typeof itemConfig.theme] ||
      itemConfig.color
    return color ? `  --color-${key}: ${color};` : null
  })
  .join("\n")}
}
`
          )
          .join("\n"),
      }}
    />
  )
}

const ChartTooltip = RechartsPrimitive.Tooltip

function ChartTooltipContent({
  active,
  payload,
  className,
  indicator = "dot",
  hideLabel = false,
  hideIndicator = false,
  label,
  labelFormatter,
  labelClassName,
  formatter,
  color,
  nameKey,
  labelKey,
}: React.ComponentProps<typeof RechartsPrimitive.Tooltip> &
  React.ComponentProps<"div"> & {
    hideLabel?: boolean
    hideIndicator?: boolean
    indicator?: "line" | "dot" | "dashed"
    nameKey?: string
    labelKey?: string
  }) {
  const { config } = useChart()

  const tooltipLabel = React.useMemo(() => {
    if (hideLabel || !payload?.length) {
      return null
    }

    const [item] = payload
    const key = `${labelKey || item?.dataKey || item?.name || "value"}`
    const itemConfig = getPayloadConfigFromPayload(config, item, key)
    const value =
      !labelKey && typeof label === "string"
        ? config[label as keyof typeof config]?.label || label
        : itemConfig?.label

    if (labelFormatter) {
      return (
        <Typography 
          variant="body2" 
          sx={{ 
            fontWeight: 500,
            ...labelClassName && { className: labelClassName }
          }}
        >
          {labelFormatter(value, payload)}
        </Typography>
      )
    }

    if (!value) {
      return null
    }

    return (
      <Typography 
        variant="body2" 
        sx={{ 
          fontWeight: 500,
          ...labelClassName && { className: labelClassName }
        }}
      >
        {value}
      </Typography>
    )
  }, [
    label,
    labelFormatter,
    payload,
    hideLabel,
    labelClassName,
    config,
    labelKey,
  ])

  if (!active || !payload?.length) {
    return null
  }

  const nestLabel = payload.length === 1 && indicator !== "dot"

  return (
    <Box
      className={className}
      sx={{
        border: 1,
        borderColor: 'divider',
        borderOpacity: 0.5,
        bgcolor: 'background.paper',
        display: 'grid',
        minWidth: '8rem',
        alignItems: 'start',
        gap: 1.5,
        borderRadius: 2,
        px: 2.5,
        py: 1.5,
        fontSize: '0.75rem',
        boxShadow: 3,
      }}
    >
      {!nestLabel ? tooltipLabel : null}
      <Box sx={{ display: 'grid', gap: 1.5 }}>
        {payload.map((item, index) => {
          const key = `${nameKey || item.name || item.dataKey || "value"}`
          const itemConfig = getPayloadConfigFromPayload(config, item, key)
          const indicatorColor = color || item.payload.fill || item.color

          return (
            <Box
              key={item.dataKey}
              sx={{
                display: 'flex',
                width: '100%',
                flexWrap: 'wrap',
                alignItems: indicator === "dot" ? 'center' : 'stretch',
                gap: 2,
                '& > svg': {
                  color: 'text.secondary',
                  height: '10px',
                  width: '10px',
                },
              }}
            >
              {formatter && item?.value !== undefined && item.name ? (
                formatter(item.value, item.name, item, index, item.payload)
              ) : (
                <>
                  {itemConfig?.icon ? (
                    <itemConfig.icon />
                  ) : (
                    !hideIndicator && (
                      <Box
                        sx={{
                          flexShrink: 0,
                          borderRadius: '2px',
                          border: 1,
                          borderColor: indicatorColor,
                          bgcolor: indicatorColor,
                          ...(indicator === "dot" && {
                            height: '10px',
                            width: '10px',
                          }),
                          ...(indicator === "line" && {
                            width: '4px',
                          }),
                          ...(indicator === "dashed" && {
                            width: 0,
                            borderWidth: '1.5px',
                            borderStyle: 'dashed',
                            bgcolor: 'transparent',
                            ...(nestLabel && { my: 0.5 }),
                          }),
                        }}
                        style={{
                          '--color-bg': indicatorColor,
                          '--color-border': indicatorColor,
                        } as React.CSSProperties}
                      />
                    )
                  )}
                  <Box
                    sx={{
                      display: 'flex',
                      flex: 1,
                      justifyContent: 'space-between',
                      lineHeight: 1,
                      alignItems: nestLabel ? 'end' : 'center',
                    }}
                  >
                    <Box sx={{ display: 'grid', gap: 1.5 }}>
                      {nestLabel ? tooltipLabel : null}
                      <Typography
                        variant="body2"
                        sx={{ color: 'text.secondary' }}
                      >
                        {itemConfig?.label || item.name}
                      </Typography>
                    </Box>
                    {item.value && (
                      <Typography
                        variant="body2"
                        sx={{
                          color: 'text.primary',
                          fontFamily: 'monospace',
                          fontWeight: 500,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {item.value.toLocaleString()}
                      </Typography>
                    )}
                  </Box>
                </>
              )}
            </Box>
          )
        })}
      </Box>
    </Box>
  )
}

const ChartLegend = RechartsPrimitive.Legend

function ChartLegendContent({
  className,
  hideIcon = false,
  payload,
  verticalAlign = "bottom",
  nameKey,
}: React.ComponentProps<"div"> &
  Pick<RechartsPrimitive.LegendProps, "payload" | "verticalAlign"> & {
    hideIcon?: boolean
    nameKey?: string
  }) {
  const { config } = useChart()

  if (!payload?.length) {
    return null
  }

  return (
    <Box
      className={className}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        ...(verticalAlign === "top" ? { pb: 3 } : { pt: 3 }),
      }}
    >
      {payload.map((item) => {
        const key = `${nameKey || item.dataKey || "value"}`
        const itemConfig = getPayloadConfigFromPayload(config, item, key)

        return (
          <Box
            key={item.value}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              '& > svg': {
                color: 'text.secondary',
                height: '12px',
                width: '12px',
              },
            }}
          >
            {itemConfig?.icon && !hideIcon ? (
              <itemConfig.icon />
            ) : (
              <Box
                sx={{
                  height: '8px',
                  width: '8px',
                  flexShrink: 0,
                  borderRadius: '2px',
                  bgcolor: item.color,
                }}
              />
            )}
            <Typography variant="body2">
              {itemConfig?.label}
            </Typography>
          </Box>
        )
      })}
    </Box>
  )
}

// Helper to extract item config from a payload.
function getPayloadConfigFromPayload(
  config: ChartConfig,
  payload: unknown,
  key: string
) {
  if (typeof payload !== "object" || payload === null) {
    return undefined
  }

  const payloadPayload =
    "payload" in payload &&
    typeof payload.payload === "object" &&
    payload.payload !== null
      ? payload.payload
      : undefined

  let configLabelKey: string = key

  if (
    key in payload &&
    typeof payload[key as keyof typeof payload] === "string"
  ) {
    configLabelKey = payload[key as keyof typeof payload] as string
  } else if (
    payloadPayload &&
    key in payloadPayload &&
    typeof payloadPayload[key as keyof typeof payloadPayload] === "string"
  ) {
    configLabelKey = payloadPayload[
      key as keyof typeof payloadPayload
    ] as string
  }

  return configLabelKey in config
    ? config[configLabelKey]
    : config[key as keyof typeof config]
}

export {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  ChartStyle,
}
