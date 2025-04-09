"use client";

import { Skeleton } from "@/components/ui/skeleton";
import React, { Fragment } from "react";

const Skeletons = () => {
  return (
    <Fragment>
      <Skeleton className="h-8 w-1/3" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
    </Fragment>
  );
};

export default Skeletons;
