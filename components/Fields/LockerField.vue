<template>
  <v-row :no-gutters="mobile">
    <FieldsLockerFieldsTabs
      :locker="locker"
      :mobile="mobile"
      :taskId="taskId"
      :boxId="boxId"
      @updateLockerData="$emit('updateLockerData', $event)"
      @verifyLocker="$emit('verifyLocker', $event)"
    />
  </v-row>
</template>

<script>
export default {
  props: {
    mobile: Boolean,
    locker: {
      type: Object,
      required: true
    },
    taskId: {
      type: Number,
      required: true
    },
    boxId: {
      type: Number,
      required: false
    }
  }
};
</script>
