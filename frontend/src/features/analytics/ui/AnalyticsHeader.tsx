import { Link } from "react-router-dom";

import type { DateRange } from "@/features/dateRangeFilter/model/DateRangeContext";
import { useDateRange } from "@/features/dateRangeFilter/model/useDateRange";
import { DateRangeControl } from "@/features/dateRangeFilter/ui/DateRangeControl";
import { Badge } from '@/shared/ui/badge';

function formatRangeLabel(range: DateRange) {
  return `${range.startDate} → ${range.endDate}`;
}

type AnalyticsCrumb = {
  label: string;
  to?: string;
};

type AnalyticsHeaderProps = {
  crumbs: AnalyticsCrumb[];
  scopeLabel?: string;
  showDateRangePicker?: boolean;
};

export function AnalyticsHeader({
  crumbs,
  scopeLabel,
  showDateRangePicker = true
}: AnalyticsHeaderProps) {
  const { range } = useDateRange();

  return (
    <div className="flex gap-2 flex-row md:items-center justify-between">
      <div className="min-w-0">
        {/* Breadcrumbs */}
        <div className="flex items-center gap-2">
          <nav className="flex items-center gap-2 text-lg text-muted-foreground">
            {crumbs.map((c, i) => {
              const isLast = i === crumbs.length - 1;
              return (
                <div key={`${c.label}-${i}`} className="flex items-center gap-2">
                  {i > 0 && <span className="opacity-60">/</span>}
                  {c.to && !isLast ? (
                    <Link
                      to={c.to}
                      className="transition-colors hover:text-foreground"
                    >
                      {c.label}
                    </Link>
                  ) : (
                    <span className={isLast ? 'text-foreground font-semibold' : ''}>
                      {c.label}
                    </span>
                  )}
                </div>
              );
            })}
          </nav>
          {scopeLabel ? (
            <Badge variant="secondary" className="h-6 px-2 text-xs">
              {scopeLabel}
            </Badge>
          ) : null}
        </div>

        {/* Optional subtext */}
        <div className="text-sm text-muted-foreground mt-1">
          {formatRangeLabel(range)}
        </div>
      </div>

      {showDateRangePicker && (
        <DateRangeControl />
      )}
    </div>
  );
}
