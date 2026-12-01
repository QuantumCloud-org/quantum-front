import { type LinkProps } from '@tanstack/react-router'

export type BackendMenuRouter = {
  name?: string
  path: string
  hidden?: boolean
  redirect?: string
  component?: string
  query?: string
  alwaysShow?: boolean
  meta?: {
    title?: string
    icon?: string
    noCache?: boolean
    requiresAuth?: boolean
    permission?: string
    roles?: string[]
    link?: string
  } | null
  children?: BackendMenuRouter[]
}

export type BreadcrumbConfig = {
  label: string
  href?: string
}

type NavigationIcon = React.ComponentType | string

type BaseNavItem = {
  title: string
  badge?: string
  icon?: NavigationIcon
}

type NavLink = BaseNavItem & {
  url: LinkProps['to'] | (string & {})
  items?: never
}

type NavCollapsible = BaseNavItem & {
  items: (BaseNavItem & { url: LinkProps['to'] | (string & {}) })[]
  url?: never
}

type NavItem = NavCollapsible | NavLink

type NavGroup = {
  title: string
  items: NavItem[]
}

export type { NavigationIcon, NavGroup, NavItem, NavCollapsible, NavLink }
