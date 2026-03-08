import { TbLink } from 'react-icons/tb'

interface ChainLinkIconProps {
  size?: number
  color?: string
}

export default function ChainLinkIcon({ size = 28, color = '#00d4ff' }: ChainLinkIconProps) {
  return <TbLink size={size} color={color} />
}
