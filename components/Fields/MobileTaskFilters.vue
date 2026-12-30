<template>
  <v-dialog
    :value="value"
    fullscreen
    hide-overlay
    :transition="false"
    content-class="mobile-task-dialog"
    @input="$emit('input', $event)"
  >
    <v-card>
      <v-toolbar color="primary" dark>
        <v-btn icon :aria-label="$t('tasks.mobile.close')" @click="close">
          <v-icon>mdi-arrow-left</v-icon>
        </v-btn>
        <v-toolbar-title>{{ $t('tasks.filterPanel') }}</v-toolbar-title>
        <v-spacer />
        <v-btn text @click="close">{{ $t('tasks.mobile.done') }}</v-btn>
      </v-toolbar>
      <div class="pa-4">
        <template v-for="header in filterHeaders">
          <div v-if="dateFields.includes(header.value)" :key="header.value">
            <div class="font-weight-medium mb-2">{{ header.text }}</div>
            <v-text-field
              v-for="suffix in ['From', 'To']"
              :key="suffix"
              :value="filters[header.value + suffix]"
              :label="
                $t(suffix === 'From' ? 'tasks.mobile.from' : 'tasks.mobile.to')
              "
              type="datetime-local"
              outlined
              @input="change(header.value + suffix, $event)"
            />
          </div>
          <v-select
            v-else-if="selectOptions[header.value]"
            :key="header.value"
            :value="filters[header.value]"
            :items="selectOptions[header.value]"
            :label="header.text"
            item-value="id"
            item-text="name"
            multiple
            chips
            clearable
            outlined
            @input="change(header.value, $event)"
          />
          <v-text-field
            v-else
            :key="header.value"
            :value="filters[header.value]"
            :label="header.text"
            clearable
            outlined
            @input="change(header.value, $event)"
          />
        </template>
      </div>
    </v-card>
  </v-dialog>
</template>

<script>
export default {
  props: {
    value: Boolean,
    headers: { type: Array, required: true },
    filters: { type: Object, required: true },
    priorities: { type: Array, required: true },
    taskTypes: { type: Array, required: true },
    locationTypes: { type: Array, required: true },
    companies: { type: Array, required: true }
  },
  data: () => ({
    dateFields: ['planned_delivery_date', 'delivery_date', 'createdAt'],
    textFields: [
      'zip',
      'city',
      'address',
      'tof_shop_id',
      'box_id',
      'serial',
      'createdBy'
    ]
  }),
  computed: {
    selectOptions() {
      return {
        priorityId: this.priorities,
        taskTypes: this.taskTypes,
        location_type: this.locationTypes,
        responsibles: this.companies
      };
    },
    filterHeaders() {
      return this.headers.filter(
        (header) =>
          header.filterable &&
          (this.dateFields.includes(header.value) ||
            this.textFields.includes(header.value) ||
            Object.prototype.hasOwnProperty.call(
              this.selectOptions,
              header.value
            ))
      );
    }
  },
  methods: {
    change(key, value) {
      this.$emit('change', {
        key,
        value: value == null ? (this.selectOptions[key] ? [] : '') : value
      });
    },
    close() {
      this.$emit('close');
      this.$emit('input', false);
    }
  }
};
</script>
