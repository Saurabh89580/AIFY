"use client";

import { useId } from "react";
import { useFormContext } from "react-hook-form";
import { createNode } from "@/features/executions/components/create-node";
import { SelectField } from "@/features/executions/components/select-field";
import {
  type NodeDialogProps,
  SettingsDialog,
  TextField,
} from "@/features/executions/components/settings-dialog";
import {
  FREQUENCIES,
  type ScheduleSettings,
  scheduleSchema,
  WEEKDAYS,
} from "../../lib/schedule";
import { VariableList } from "../variable-list";

const VARIABLES = [
  {
    template: "{{schedule.time}}",
    description: "when the run was due, e.g. 2027-01-04T09:00:00.000Z",
  },
];

const FREQUENCY_OPTIONS = Object.entries(FREQUENCIES).map(([value, label]) => ({
  value,
  label,
}));
const WEEKDAY_OPTIONS = WEEKDAYS.map((day) => ({ value: day, label: day }));
const TIME_OPTIONS = Array.from({ length: 24 * 4 }, (_, index) => {
  const hour = String(Math.floor(index / 4)).padStart(2, "0");
  const time = `${hour}:${String((index % 4) * 15).padStart(2, "0")}`;
  return { value: time, label: time };
});

const ScheduleFields = () => {
  const { frequency } = useFormContext<ScheduleSettings>().watch();
  const timeZoneListId = useId();
  if (frequency === "quarter_hour" || frequency === "hourly") return null;

  return (
    <>
      {frequency === "weekly" && (
        <SelectField name="weekday" label="Day" options={WEEKDAY_OPTIONS} />
      )}
      <SelectField name="time" label="Time" options={TIME_OPTIONS} />
      <TextField name="timeZone" label="Time zone" list={timeZoneListId} />
      <datalist id={timeZoneListId}>
        {Intl.supportedValuesOf("timeZone").map((timeZone) => (
          <option key={timeZone} value={timeZone} />
        ))}
      </datalist>
    </>
  );
};

const ScheduleDialog = ({
  data,
  ...props
}: NodeDialogProps<ScheduleSettings>) => (
  <SettingsDialog
    {...props}
    title="Schedule"
    description="Starts running once you save the workflow. Remove this node to stop it."
    schema={scheduleSchema}
    defaultValues={{
      frequency: data.frequency ?? "daily",
      time: data.time ?? "09:00",
      weekday: data.weekday ?? "Monday",
      timeZone:
        data.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
    }}
  >
    <SelectField
      name="frequency"
      label="How often"
      options={FREQUENCY_OPTIONS}
    />
    <ScheduleFields />
    <VariableList variables={VARIABLES} />
  </SettingsDialog>
);

const describeSchedule = ({
  frequency,
  time,
  weekday,
  timeZone,
}: Partial<ScheduleSettings>) => {
  if (!frequency) return undefined;
  if (frequency === "daily") return `Every day at ${time} (${timeZone})`;
  if (frequency === "weekly") return `${weekday} at ${time} (${timeZone})`;
  return FREQUENCIES[frequency];
};

export const ScheduleTriggerNode = createNode<ScheduleSettings>({
  displayName: "ScheduleTriggerNode",
  Dialog: ScheduleDialog,
  describe: describeSchedule,
});
