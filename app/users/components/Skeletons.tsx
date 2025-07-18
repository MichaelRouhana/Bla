"use client";

import { Skeleton } from "@mui/material";
import React, { Fragment } from "react";

const Skeletons = () => {
  return (
    <Fragment>
      <Skeleton variant="rounded" sx={{ height: 32, width: "33.333333%" }} />
      <Skeleton variant="rounded" sx={{ height: 40, width: "100%" }} />
      <Skeleton variant="rounded" sx={{ height: 40, width: "100%" }} />
      <Skeleton variant="rounded" sx={{ height: 40, width: "100%" }} />
    </Fragment>
  );
};

export default Skeletons;
