import { Motion, MotionGroup } from '@momo-framework/motion'
import type { App, Plugin } from 'vue'
import { install } from './install.ts'
import type { MomoUIOptions } from './config.ts'
import Accordion from './components/Accordion.vue'
import Alert from './components/Alert.vue'
import AppShell from './components/AppShell.vue'
import AspectRatio from './components/AspectRatio.vue'
import Avatar from './components/Avatar.vue'
import Badge from './components/Badge.vue'
import Breadcrumbs from './components/Breadcrumbs.vue'
import Button from './components/Button.vue'
import ButtonGroup from './components/ButtonGroup.vue'
import Calendar from './components/Calendar.vue'
import Card from './components/Card.vue'
import Carousel from './components/Carousel.vue'
import Checkbox from './components/Checkbox.vue'
import Clock from './components/Clock.vue'
import Collapsible from './components/Collapsible.vue'
import ColorPicker from './components/ColorPicker.vue'
import Combobox from './components/Combobox.vue'
import CommandPalette from './components/CommandPalette.vue'
import ConfirmDialog from './components/ConfirmDialog.vue'
import Container from './components/Container.vue'
import ContextMenu from './components/ContextMenu.vue'
import ConversationItem from './components/ConversationItem.vue'
import DataTable from './components/DataTable.vue'
import DateDivider from './components/DateDivider.vue'
import DatePicker from './components/DatePicker.vue'
import DateRangePicker from './components/DateRangePicker.vue'
import Defaults from './components/Defaults.vue'
import DescriptionList from './components/DescriptionList.vue'
import Dialog from './components/Dialog.vue'
import Divider from './components/Divider.vue'
import EmptyState from './components/EmptyState.vue'
import Field from './components/Field.vue'
import FileUpload from './components/FileUpload.vue'
import Form from './components/Form.vue'
import FullscreenButton from './components/FullscreenButton.vue'
import Grid from './components/Grid.vue'
import Heading from './components/Heading.vue'
import HoverCard from './components/HoverCard.vue'
import Icon from './components/Icon.vue'
import Input from './components/Input.vue'
import Kbd from './components/Kbd.vue'
import Link from './components/Link.vue'
import List from './components/List.vue'
import LocaleSwitcher from './components/LocaleSwitcher.vue'
import Menu from './components/Menu.vue'
import Message from './components/Message.vue'
import MessageGroup from './components/MessageGroup.vue'
import NavigationSwitcher from './components/NavigationSwitcher.vue'
import NavList from './components/NavList.vue'
import NumberInput from './components/NumberInput.vue'
import Pagination from './components/Pagination.vue'
import Panel from './components/Panel.vue'
import PasswordInput from './components/PasswordInput.vue'
import PinInput from './components/PinInput.vue'
import Popover from './components/Popover.vue'
import Progress from './components/Progress.vue'
import RadioGroup from './components/RadioGroup.vue'
import Rating from './components/Rating.vue'
import ScrollArea from './components/ScrollArea.vue'
import SegmentedControl from './components/SegmentedControl.vue'
import Select from './components/Select.vue'
import SelectionBar from './components/SelectionBar.vue'
import Skeleton from './components/Skeleton.vue'
import Slider from './components/Slider.vue'
import Spacer from './components/Spacer.vue'
import Spinner from './components/Spinner.vue'
import Split from './components/Split.vue'
import Stack from './components/Stack.vue'
import Stat from './components/Stat.vue'
import Stepper from './components/Stepper.vue'
import Switch from './components/Switch.vue'
import Tabs from './components/Tabs.vue'
import Tag from './components/Tag.vue'
import TagsInput from './components/TagsInput.vue'
import Text from './components/Text.vue'
import Textarea from './components/Textarea.vue'
import ThemeScope from './components/ThemeScope.vue'
import ThemeSwitcher from './components/ThemeSwitcher.vue'
import Timeline from './components/Timeline.vue'
import TimePicker from './components/TimePicker.vue'
import DurationInput from './components/DurationInput.vue'
import TimeRangePicker from './components/TimeRangePicker.vue'
import ToastViewport from './components/ToastViewport.vue'
import ToggleButton from './components/ToggleButton.vue'
import Toolbar from './components/Toolbar.vue'
import Tooltip from './components/Tooltip.vue'
import Tree from './components/Tree.vue'
import VisuallyHidden from './components/VisuallyHidden.vue'

export const components = {
  Accordion,
  Alert,
  AppShell,
  AspectRatio,
  Avatar,
  Badge,
  Breadcrumbs,
  Button,
  ButtonGroup,
  Calendar,
  Card,
  Carousel,
  Checkbox,
  Clock,
  Collapsible,
  ColorPicker,
  Combobox,
  CommandPalette,
  ConfirmDialog,
  Container,
  ContextMenu,
  ConversationItem,
  DataTable,
  DateDivider,
  DatePicker,
  DateRangePicker,
  Defaults,
  DescriptionList,
  Dialog,
  Divider,
  EmptyState,
  Field,
  FileUpload,
  Form,
  FullscreenButton,
  Grid,
  Heading,
  HoverCard,
  Icon,
  Input,
  Kbd,
  Link,
  List,
  LocaleSwitcher,
  Menu,
  Message,
  MessageGroup,
  Motion,
  MotionGroup,
  NavigationSwitcher,
  NavList,
  NumberInput,
  Pagination,
  Panel,
  PasswordInput,
  PinInput,
  Popover,
  Progress,
  RadioGroup,
  Rating,
  ScrollArea,
  SegmentedControl,
  Select,
  SelectionBar,
  Skeleton,
  Slider,
  Spacer,
  Spinner,
  Split,
  Stack,
  Stat,
  Stepper,
  Switch,
  Tabs,
  Tag,
  TagsInput,
  Text,
  Textarea,
  ThemeScope,
  ThemeSwitcher,
  Timeline,
  TimePicker,
  DurationInput,
  TimeRangePicker,
  ToastViewport,
  ToggleButton,
  Toolbar,
  Tooltip,
  Tree,
  VisuallyHidden,
}

export type ComponentName = keyof typeof components

export const MomoUI: Plugin<[MomoUIOptions?]> = {
  install: (app: App, options: MomoUIOptions = {}) => {
    install(app, options, components)
  },
}

export default MomoUI

export { Accordion, Alert, AppShell, AspectRatio, Avatar, Badge, Breadcrumbs, Button, ButtonGroup, Calendar, Card, Carousel, Checkbox, Clock, Collapsible, ColorPicker, Combobox, CommandPalette, ConfirmDialog, Container, ContextMenu, ConversationItem, DataTable, DateDivider, DatePicker, DateRangePicker, Defaults, DescriptionList, Dialog, Divider, DurationInput, EmptyState, Field, FileUpload, Form, FullscreenButton, Grid, Heading, HoverCard, Icon, Input, Kbd, Link, List, LocaleSwitcher, Menu, Message, MessageGroup, Motion, MotionGroup, NavigationSwitcher, NavList, NumberInput, Pagination, Panel, PasswordInput, PinInput, Popover, Progress, RadioGroup, Rating, ScrollArea, SegmentedControl, Select, SelectionBar, Skeleton, Slider, Spacer, Spinner, Split, Stack, Stat, Stepper, Switch, Tabs, Tag, TagsInput, Text, Textarea, ThemeScope, ThemeSwitcher, Timeline, TimePicker, TimeRangePicker, ToastViewport, ToggleButton, Toolbar, Tooltip, Tree, VisuallyHidden }
export { applyPreset, CONFIG, createConfig, useConfig, useT } from './config.ts'
export { install } from './install.ts'
export { useTheme } from './composables/use-theme.ts'
export { vRipple } from './directives/ripple.ts'
export { tokens } from './tokens.ts'
export type { KitCssOptions, MomoUIConfig, MomoUIOptions } from './config.ts'
export { usePart } from './pt.ts'
export type { GlobalPassThrough, PartValue, PassThrough } from './pt.ts'
export { useDraft, useEmptyWhen, useField, provideField } from './composables/field.ts'
export type { FieldContext, FieldDraft } from './composables/field.ts'
export { useFloating } from './composables/floating.ts'
export type { Placement } from './composables/floating.ts'
export { useDismiss } from './composables/dismiss.ts'
export { focusable, useFocusTrap } from './composables/focus.ts'
export { useScrollLock } from './composables/scroll-lock.ts'
export { useColorMode } from './composables/theme.ts'
export type { ColorMode, ColorModeSource } from './composables/theme.ts'
export { useToast } from './composables/toast.ts'
export { useConfirm } from './composables/confirm.ts'
export type { ConfirmOptions } from './composables/confirm.ts'
export { createIconStore, fetchableName, ICON, isIconData, isIconProp, LUCIDE, lookupIcon, normalizeIcon, parseIconName, registerIconCollection, remoteState, resetIconRegistry, SYSTEM_ICONS, useSystemIcons } from './icons/index.ts'
export type { IconCollection, IconData, IconifyAlias, IconifyIcon, IconifyJSON, IconName, IconProp, IconSource, IconStore, SystemIcon } from './icons/index.ts'
export type { IconConfig, IconOptions } from './config.ts'
export { useFullscreen } from './composables/fullscreen.ts'
export { useLocale } from './composables/locale.ts'
export { withViewTransition } from './composables/view-transition.ts'
export type { ViewTransitionKind } from './composables/view-transition.ts'
export { formatDuration, formatTime, hourCycleOf, parseTime } from './composables/times.ts'
export { parseDuration } from './components/DurationInput.text.ts'
export type { DayMinute, HourCycle } from './composables/times.ts'
export type { ClockView } from './components/Clock.vue'
export { useShell } from './composables/shell.ts'
export type { NavOrientation, ShellContext, ShellLayout, ShellNavigation, ShellRail, ShellReveal } from './composables/shell.ts'
export type { Toast, ToastAction, ToastInput, Tone } from './composables/toast.ts'
export { createTranslator, directionOf, fromVueI18n, messages, nameOf, registerMessages } from './i18n.ts'
export type { MessageKey, MessageParams, Messages, Translator, VueI18nLike } from './i18n.ts'
export type { LocaleOption } from './composables/locale.ts'
export type { ButtonProps } from './components/Button.vue'
export type { HeadingSize } from './components/Heading.vue'
export type { Column, Sort } from './components/DataTable.vue'
export type { PasswordRule } from './components/PasswordInput.vue'
export type { MenuItem } from './components/Menu.vue'
export type { FormProblem } from './components/Form.vue'
export type { Rule } from './composables/form.ts'
export { rules } from './composables/form.ts'
export type { NavGroup, NavItem } from './components/NavList.vue'
export type { SelectOption } from './components/Select.vue'
export type { TabItem } from './components/Tabs.vue'
export type { Crumb } from './components/Breadcrumbs.vue'
export type { Description } from './components/DescriptionList.vue'
export type { ListItem } from './components/List.vue'
export type { RadioOption } from './components/RadioGroup.vue'
export type { SegmentOption } from './components/SegmentedControl.vue'
export type { TimelineItem } from './components/Timeline.vue'
export type { AccordionItem } from './components/Accordion.vue'
export type { StepItem } from './components/Stepper.vue'
export { provideDefaults, useDefaults } from './composables/defaults.ts'
export type { ComponentDefaults, Resolved } from './composables/defaults.ts'
export { formatBytes } from './bytes.ts'
export { containerSizes, controlSizes, spaces } from './scale.ts'
export type { Align, ContainerSize, ControlSize, Justify, Space } from './scale.ts'
export * from '@momo-framework/motion'
export type { MotionOptions } from './motion/install.ts'
export { overlayEnter, overlayLeave } from './motion/overlays.ts'
export type { OverlayContext, OverlayKind, OverlayMotion } from './motion/overlays.ts'
export type { TreeNode } from './components/Tree.vue'
export type { PaletteCommand } from './components/CommandPalette.vue'
export { addDays, addMonths, firstDayOf, formatNumeric, fromIso, parseDate, today, toIso } from './composables/dates.ts'
export type { IsoDate } from './composables/dates.ts'
