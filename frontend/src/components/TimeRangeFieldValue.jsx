import * as React from 'react';
import { DemoContainer } from '@mui/x-date-pickers/internals/demo';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';

import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { SingleInputTimeRangeField } from '@mui/x-date-pickers-pro/SingleInputTimeRangeField';

export default function TimeRangeFieldValue({timeRange, setTimeRange}) {
   
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <DemoContainer
        components={['SingleInputTimeRangeField']}
      >
        <SingleInputTimeRangeField
          label="Start - End time"
          value={timeRange}
          onChange={(newValue) => setTimeRange(newValue)}
        />
      </DemoContainer>
    </LocalizationProvider>
  );
}
