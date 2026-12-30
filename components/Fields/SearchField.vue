<template>
  <v-text-field
    v-model="searchText"
    :label="$t('tasks.searchLabel')"
    clear-icon="mdi-close-circle"
    clearable
    hide-details
    outlined
    @input="onInput"
    @blur="submitSearch"
    @keydown.enter.prevent="submitSearch"
    @click:clear="clear()"
  ></v-text-field>
</template>

<script>
export default {
  data() {
    return {
      searchText: this.$store.getters['task/tasks/getFilters'].searchText || '',
      debounceTimer: null,
      debounceMs: 1200,
      lastSubmittedValue:
        this.$store.getters['task/tasks/getFilters'].searchText || ''
    };
  },
  beforeDestroy() {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
  },
  methods: {
    onInput() {
      const value = this.searchText ?? '';
      if (value === '') {
        this.runClearSearch();
        return;
      }

      if (this.debounceTimer) {
        clearTimeout(this.debounceTimer);
      }

      this.debounceTimer = setTimeout(() => {
        this.submitSearch();
      }, this.debounceMs);
    },

    async submitSearch() {
      if (this.debounceTimer) {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = null;
      }

      const value = this.searchText ?? '';
      if (value === '') {
        this.runClearSearch();
        return;
      }

      if (value === this.lastSubmittedValue) {
        return;
      }

      this.lastSubmittedValue = value;
      if (value) {
        const result = await this.$store.dispatch(
          'task/tasks/setSearchText',
          value
        );
        this.notifySearchError(result);
      }
    },

    async runClearSearch() {
      if (this.debounceTimer) {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = null;
      }

      if (this.lastSubmittedValue === '') {
        return;
      }

      this.lastSubmittedValue = '';
      const result = await this.$store.dispatch('task/tasks/clearSearchText');
      this.notifySearchError(result);
    },

    notifySearchError(result) {
      if (!result.success && !result.stale) {
        this.lastSubmittedValue = null;
        this.$store.dispatch('notification/addNotification', {
          type: 'error',
          message: result.message,
          timeout: 5000
        });
      }
    },

    clear() {
      this.searchText = '';
      this.runClearSearch();
    }
  }
};
</script>
