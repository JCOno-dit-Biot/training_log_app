import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronRight } from "lucide-react";

import type { Dog } from '@/entities/dogs/model';

import { Button } from '../button';

interface SidebarItemProps {
  to: string;
  label: string;
  icon?: React.ReactNode;
}

export default function SidebarItem({ to, label, icon }: SidebarItemProps) {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Button
      asChild
      variant={isActive ? 'secondary' : 'ghost'}
      className="h-12 w-full justify-start px-4 gap-3"
    >
      <Link
        to={to}
        className={`text-lg w-full flex items-center gap-3`}
      >
        <span className="h-5 w-5">{icon}</span>
        <span>{label}</span>
      </Link>
    </Button>
  );
}

export type AnalyticsSidebarGroupProps = {
  dogs: Dog[];
  icon?: React.ReactNode;
};

export function AnalyticsSidebarGroup({ dogs, icon }: AnalyticsSidebarGroupProps) {
  const location = useLocation();

  const isAnalyticsOverview = location.pathname === "/analytics";
  const isDogAnalyticsRoute = location.pathname.startsWith("/analytics/dogs/");

  const [open, setOpen] = React.useState(isAnalyticsOverview || isDogAnalyticsRoute);

  React.useEffect(() => {
    if (isAnalyticsOverview || isDogAnalyticsRoute) {
      setOpen(true);
    }
  }, [isAnalyticsOverview, isDogAnalyticsRoute]);

  return (
    <div className="space-y-1">
      {/* Top row */}
      <div className="flex w-full items-center gap-1">
        <Button
          asChild
          variant={isAnalyticsOverview ? "secondary" : "ghost"}
          className="h-12 justify-start px-4 gap-3"
        >
          <Link to={`/analytics${location.search}`} className="flex items-center gap-3 w-full">
            <span className="h-5 w-5">{icon}</span>
            <span className="flex-1 text-left">Analytics</span>
          </Link>
        </Button>

        {/* Chevron */}
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className={`ml-[-40px] p-2 z-10 ${isAnalyticsOverview ? 'text-secondary-foreground' : 'text-primary-foreground'}`}
        >
          {open ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </button>

      </div>

      {/* Expanded content */}
      {
        open && (
          <div className="ml-6 space-y-1 pl-2">

            {/* Dogs */}
            {dogs.map((dog) => {
              const to = `/analytics/dogs/${dog.id}${location.search}`;
              const active = location.pathname.startsWith(`/analytics/dogs/${dog.id}`);
              const dogColor = dog.color ? dog.color : "#f5f2ea"
              return (
                <Button
                  key={dog.id}
                  asChild
                  variant={active ? "secondary" : "ghost"}
                  className="relative h-10 w-full justify-start px-4 text-sm"
                >
                  <Link to={to} className="flex items-center w-full">
                    {active && (
                      <span
                        className="absolute left-0 top-0 bottom-0 w-1.5 rounded-l"
                        style={{ backgroundColor: dogColor }}
                      />
                    )}
                    <span>{dog.name} </span></Link>
                </Button>
              );
            })}
          </div>
        )
      }
    </div >
  );
}