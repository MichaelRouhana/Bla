import { IconTrendingDown, IconTrendingUp } from "@tabler/icons-react"
import { 
  Card, 
  CardContent, 
  CardHeader, 
  Typography, 
  Box
} from "@mui/material"
import { Badge } from "@/components/ui/badge"

export function SectionCards() {
  return (
    <Box sx={{ px: { xs: 2, lg: 3 } }}>
      <Box 
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, 1fr)',
            xl: 'repeat(4, 1fr)'
          },
          gap: 2
        }}
      >
        <Card 
          sx={{
            background: 'linear-gradient(to top, rgba(25, 118, 210, 0.05), rgba(255, 255, 255, 0.8))',
            boxShadow: 1,
            height: '100%',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <CardHeader sx={{ pb: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Total Revenue
            </Typography>
            <Typography 
              variant="h4" 
              component="h3" 
              sx={{ 
                fontWeight: 600,
                fontFeatureSettings: '"tnum"',
                fontSize: { xs: '1.5rem', sm: '2rem' }
              }}
            >
              $1,250.00
            </Typography>
            <Box sx={{ mt: 1 }}>
              <Badge variant="outline">
                <IconTrendingUp />
                +12.5%
              </Badge>
            </Box>
          </CardHeader>
          <CardContent sx={{ pt: 0, mt: 'auto' }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 500 }}>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  Trending up this month
                </Typography>
                <IconTrendingUp size={16} />
              </Box>
              <Typography variant="body2" color="text.secondary">
                Visitors for the last 6 months
              </Typography>
            </Box>
          </CardContent>
        </Card>

        <Card 
          sx={{
            background: 'linear-gradient(to top, rgba(25, 118, 210, 0.05), rgba(255, 255, 255, 0.8))',
            boxShadow: 1,
            height: '100%',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <CardHeader sx={{ pb: 1 }}>
            <Typography variant="body2" color="text.secondary">
              New Customers
            </Typography>
            <Typography 
              variant="h4" 
              component="h3" 
              sx={{ 
                fontWeight: 600,
                fontFeatureSettings: '"tnum"',
                fontSize: { xs: '1.5rem', sm: '2rem' }
              }}
            >
              1,234
            </Typography>
            <Box sx={{ mt: 1 }}>
              <Badge variant="outline">
                <IconTrendingDown />
                -20%
              </Badge>
            </Box>
          </CardHeader>
          <CardContent sx={{ pt: 0, mt: 'auto' }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 500 }}>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  Down 20% this period
                </Typography>
                <IconTrendingDown size={16} />
              </Box>
              <Typography variant="body2" color="text.secondary">
                Acquisition needs attention
              </Typography>
            </Box>
          </CardContent>
        </Card>

        <Card 
          sx={{
            background: 'linear-gradient(to top, rgba(25, 118, 210, 0.05), rgba(255, 255, 255, 0.8))',
            boxShadow: 1,
            height: '100%',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <CardHeader sx={{ pb: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Active Accounts
            </Typography>
            <Typography 
              variant="h4" 
              component="h3" 
              sx={{ 
                fontWeight: 600,
                fontFeatureSettings: '"tnum"',
                fontSize: { xs: '1.5rem', sm: '2rem' }
              }}
            >
              45,678
            </Typography>
            <Box sx={{ mt: 1 }}>
              <Badge variant="outline">
                <IconTrendingUp />
                +12.5%
              </Badge>
            </Box>
          </CardHeader>
          <CardContent sx={{ pt: 0, mt: 'auto' }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 500 }}>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  Strong user retention
                </Typography>
                <IconTrendingUp size={16} />
              </Box>
              <Typography variant="body2" color="text.secondary">
                Engagement exceed targets
              </Typography>
            </Box>
          </CardContent>
        </Card>

        <Card 
          sx={{
            background: 'linear-gradient(to top, rgba(25, 118, 210, 0.05), rgba(255, 255, 255, 0.8))',
            boxShadow: 1,
            height: '100%',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <CardHeader sx={{ pb: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Growth Rate
            </Typography>
            <Typography 
              variant="h4" 
              component="h3" 
              sx={{ 
                fontWeight: 600,
                fontFeatureSettings: '"tnum"',
                fontSize: { xs: '1.5rem', sm: '2rem' }
              }}
            >
              4.5%
            </Typography>
            <Box sx={{ mt: 1 }}>
              <Badge variant="outline">
                <IconTrendingUp />
                +4.5%
              </Badge>
            </Box>
          </CardHeader>
          <CardContent sx={{ pt: 0, mt: 'auto' }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 500 }}>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  Steady performance increase
                </Typography>
                <IconTrendingUp size={16} />
              </Box>
              <Typography variant="body2" color="text.secondary">
                Meets growth projections
              </Typography>
            </Box>
          </CardContent>
        </Card>
      </Box>
    </Box>
  )
}
