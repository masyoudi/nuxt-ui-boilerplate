import theme from '#build/ui/table';
import { tv } from 'tailwind-variants';

const tableThemeVariants = {
  virtualize: {
    true: {},
    false: {}
  },
  mobileCards: {
    true: {
      base: 'block lg:table',
      tbody: 'block lg:table-row-group',
      thead: 'w-full hidden lg:table-row-group',
      tr: 'block lg:table-row',
      th: 'hidden lg:table-cell',
      td: [
        'flex lg:table-cell justify-between gap-2.5 p-2.5 lg:p-4 text-right lg:text-left',
        '[&:has([role=checkbox])]:pe-2.5 lg:[&:has([role=checkbox])]:pe-0',
        'before:content-[attr(data-label)] before:text-default before:font-semibold lg:before:content-[unset]'
      ]
    }
  },
  variant: {
    bordered: {
      root: 'border border-default rounded-md',
      th: 'not-first:border-l not-first:border-l-default'
    },
    striped: {
      tbody: '[&>tr[data-row-striped=even]]:bg-default [&>tr[data-row-striped=odd]]:bg-elevated'
    },
    separated: {
      th: 'py-1',
      td: 'py-2 whitespace-break-spaces',
      tbody: '[&>tr]:bg-default',
      loading: 'bg-default lg:border lg:border-default py-0',
      empty: 'bg-default lg:border lg:border-default py-0'
    }
  }
};

const tableThemeCompoundVariants = [
  {
    variant: ['bordered' as const, 'striped' as const, 'separated' as const],
    class: {
      td: 'align-top'
    }
  },
  {
    loading: false,
    variant: 'bordered' as const,
    class: {
      separator: 'bg-(--ui-border)'
    }
  },
  {
    mobileCards: true,
    variant: 'bordered' as const,
    class: {
      td: 'lg:not-first:border-l lg:not-first:border-l-default'
    }
  },
  {
    mobileCards: false,
    variant: 'bordered' as const,
    class: {
      td: 'not-first:border-l not-first:border-l-default'
    }
  },
  {
    variant: 'separated' as const,
    virtualize: false,
    class: {
      tbody: 'divide-0'
    }
  },
  {
    variant: 'separated' as const,
    mobileCards: true,
    class: {
      base: 'border-collapse lg:border-separate border-spacing-y-0 lg:border-spacing-y-3',
      tbody: 'space-y-3 lg:space-y-0',
      tr: 'border border-default lg:border-0 rounded-lg lg:rounded-none divide-y divide-muted lg:divide-y-0',
      td: 'lg:border-y lg:first:border-l lg:last:border-r lg:border-default lg:first:rounded-s-lg lg:last:rounded-e-lg',
      loading: 'block lg:table-cell rounded-lg',
      empty: 'block lg:table-cell rounded-lg'
    }
  },
  {
    variant: 'separated' as const,
    mobileCards: false,
    class: {
      base: 'border-separate border-spacing-x-0 border-spacing-y-3',
      td: 'border-y first:border-l last:border-r border-default first:rounded-s-lg last:rounded-e-lg'
    }
  },
  {
    variant: 'separated' as const,
    virtualize: true,
    class: {
      base: 'border-spacing-y-0 lg:border-spacing-y-0',
      tbody: 'space-y-0'
    }
  },
  {
    variant: 'separated' as const,
    mobileCards: true,
    loading: false,
    class: {
      separator: 'bg-transparent'
    }
  }
];

export const dataTableTheme = tv({
  ...theme,
  slots: {
    ...theme.slots,
    td: [
      theme.slots.td,
      'whitespace-normal break-words tabular-nums'
    ]
  },
  variants: {
    ...theme.variants,
    ...tableThemeVariants
  },
  compoundVariants: [...theme.compoundVariants, ...tableThemeCompoundVariants]
});
