<template>
  <div>
    <BounceLoader :loading="isSearchLoading" />
    <div v-if="groupedTasks" class="mt-6">
      <PagesTasksTaskFilter
        :tasks="[]"
        :download-new-points="downloadNewPoints"
        @uploadBatchTasks="handleUploadBatchTasks"
        @createTask="handleCreateTask"
      />
      <div v-if="$vuetify.breakpoint.smAndDown" class="task-status-grid">
        <v-card
          v-for="(group, statusId) in groupedTasks"
          v-show="!searchCounts || searchCounts[statusId] > 0"
          :key="statusId"
          class="task-status-card"
          :style="{ borderLeft: '4px solid ' + group.color }"
          outlined
          role="button"
          tabindex="0"
          @click="openMobileStatus(statusId)"
          @keydown.enter.prevent="openMobileStatus(statusId)"
          @keydown.space.prevent="openMobileStatus(statusId)"
        >
          <div class="task-status-card__title">{{ group.title }}</div>
          <div class="task-status-card__count">
            {{ tasks.serverItemLengthByStatus[statusId]?.count || 0 }}
          </div>
          <div class="text--secondary">{{ $t('tasks.mobile.openStatus') }}</div>
        </v-card>
        <v-dialog
          :value="mobileStatusId !== null"
          fullscreen
          hide-overlay
          :transition="false"
          content-class="mobile-task-dialog"
          @input="!$event && closeMobileStatus()"
        >
          <v-card v-if="renderedMobileStatusId !== null">
            <v-toolbar color="primary" dark>
              <v-btn
                icon
                :aria-label="$t('tasks.mobile.close')"
                @click="closeMobileStatus"
              >
                <v-icon>mdi-arrow-left</v-icon>
              </v-btn>
              <v-toolbar-title>{{
                groupedTasks[renderedMobileStatusId]?.title
              }}</v-toolbar-title>
            </v-toolbar>
            <div class="pa-3">
              <AccordionField
                v-if="groupedTasks[renderedMobileStatusId]"
                :key="renderedMobileStatusId"
                :status-id="renderedMobileStatusId"
                :is-expanded="mobileStatusId !== null"
                :mobile="true"
                :mobile-task-id="mobileTaskId"
                :mobile-filters-open="mobileFiltersOpen"
                :server-items-length="
                  tasks.serverItemLengthByStatus[renderedMobileStatusId]
                    ?.count || 0
                "
                :headers="tasks.headers"
                :statuses="tasks.statuses"
                :fees="tasks.fees"
                :allowed-statuses="tasks.allowedStatuses"
                :location-types="tasks.locationTypes"
                :task-types="tasks.taskTypes"
                :responsibles="tasks.responsibles"
                :locker-serials="tasks.lockerSerials"
                :companies="tasks.companies"
                :priorities="tasks.priorities"
                @open-mobile-task="openMobileTask"
                @close-mobile-task="closeMobileSubpage"
                @open-mobile-filters="openMobileFilters"
                @close-mobile-filters="closeMobileSubpage"
              />
            </div>
          </v-card>
        </v-dialog>
      </div>
      <v-expansion-panels v-else v-model="expandedAccordions" multiple>
        <AccordionField
          v-for="(group, statusId, index) in groupedTasks"
          :key="statusId"
          v-show="!searchCounts || searchCounts[statusId] > 0"
          :ref="'accordion-' + statusId"
          :title="group.title"
          :status-id="statusId"
          :is-expanded="expandedAccordions.includes(index)"
          :status-color="group.color"
          :server-items-length="
            tasks.serverItemLengthByStatus[statusId]?.count || 0
          "
          :headers="tasks.headers"
          :statuses="tasks.statuses"
          :fees="tasks.fees"
          :allowed-statuses="tasks.allowedStatuses"
          :location-types="tasks.locationTypes"
          :task-types="tasks.taskTypes"
          :responsibles="tasks.responsibles"
          :locker-serials="tasks.lockerSerials"
          :companies="tasks.companies"
          :priorities="tasks.priorities"
        >
        </AccordionField>
      </v-expansion-panels>
    </div>
    <v-sheet v-else>
      <v-card-title class="text-h5">{{ $t('tasks.noData') }}</v-card-title>
    </v-sheet>
  </div>
</template>

<script>
import { mapState } from 'vuex';
import { taskMixin } from '@/mixins/taskMixin.js';
import AccordionField from '../../components/Fields/AccordionField.vue';
import BounceLoader from '@/components/BounceLoader.vue';

export default {
  name: 'AdminTasks',
  components: { AccordionField, BounceLoader },
  mixins: [taskMixin],
  data() {
    return {
      mobileStatusId: null,
      renderedMobileStatusId: null,
      mobileTaskId: null,
      mobileFiltersOpen: false,
      mobileHistorySession: null,
      mobileHistoryBackPending: false
    };
  },
  computed: {
    ...mapState('task/tasks', {
      statusGroups: (state) => state.statusGroups,
      storeHeaders: (state) => state.headers,
      storeStatuses: (state) => state.statuses,
      storeFees: (state) => state.fees,
      storeAllowedStatuses: (state) => state.allowedStatuses,
      storeLocationTypes: (state) => state.locationTypes,
      storeTaskTypes: (state) => state.taskTypes,
      storeResponsibles: (state) => state.responsibles,
      storeLockerSerials: (state) => state.lockerSerials,
      storeCompanies: (state) => state.companies,
      storePriorities: (state) => state.priorities,
      serverItemLengthByStatus: (state) => state.serverItemLengthByStatus,
      searchCounts: (state) => state.searchCounts,
      isSearchLoading: (state) => state.isSearchLoading
    }),

    expandedAccordions: {
      get() {
        const statusIds = Object.keys(this.groupedTasks);
        return this.$store.state.task.tasks.expandedAccordions
          .map((statusId) => statusIds.indexOf(statusId))
          .filter((index) => index !== -1);
      },
      set(indices) {
        const statusIds = Object.keys(this.groupedTasks);
        this.$store.commit(
          'task/tasks/SET_EXPANDED_ACCORDIONS',
          indices.map((index) => statusIds[index]).filter(Boolean)
        );
      }
    },

    groupedTasks() {
      return this.statusGroups;
    },

    tasks() {
      return {
        headers: [...this.storeHeaders],
        statuses: this.storeStatuses,
        fees: this.storeFees,
        allowedStatuses: this.storeAllowedStatuses,
        locationTypes: this.storeLocationTypes,
        taskTypes: this.storeTaskTypes,
        responsibles: this.storeResponsibles,
        lockerSerials: this.storeLockerSerials,
        companies: this.storeCompanies,
        priorities: this.storePriorities,
        serverItemLengthByStatus: this.serverItemLengthByStatus
      };
    }
  },
  watch: {
    async '$i18n.locale'() {
      await this.fetchInitialData();
    },
    '$vuetify.breakpoint.smAndDown'(mobile) {
      if (!mobile && this.mobileStatusId !== null) {
        this.closeMobileHistory(
          this.mobileTaskId !== null || this.mobileFiltersOpen ? 2 : 1
        );
      }
    }
  },
  async mounted() {
    this.mobileHistorySession = `${Date.now()}-${Math.random()}`;
    window.addEventListener('popstate', this.handleMobileHistory);
    this.turnOnLoading();
    await this.fetchInitialData();
    this.turnOffLoading();
  },
  beforeDestroy() {
    window.removeEventListener('popstate', this.handleMobileHistory);
  },
  methods: {
    pushMobileHistory(state) {
      if (this.mobileHistoryBackPending) return;
      window.history.pushState(
        {
          ...window.history.state,
          mmsTaskMobileNavigation: {
            session: this.mobileHistorySession,
            ...state
          }
        },
        '',
        window.location.href
      );
      this.applyMobileHistory(state);
    },
    applyMobileHistory(state) {
      this.mobileStatusId = state?.statusId ?? null;
      if (this.mobileStatusId !== null) {
        this.renderedMobileStatusId = this.mobileStatusId;
      }
      this.mobileTaskId = state?.taskId ?? null;
      this.mobileFiltersOpen = Boolean(state?.filtersOpen);
    },
    handleMobileHistory(event) {
      this.mobileHistoryBackPending = false;
      const state = event.state?.mmsTaskMobileNavigation;
      this.applyMobileHistory(
        state?.session === this.mobileHistorySession ? state : null
      );
    },
    closeMobileHistory(steps = 1) {
      if (this.mobileHistoryBackPending) return;
      const state = window.history.state?.mmsTaskMobileNavigation;
      if (state?.session === this.mobileHistorySession) {
        this.mobileHistoryBackPending = true;
        window.history.go(-steps);
      } else {
        this.applyMobileHistory(null);
      }
    },
    openMobileStatus(statusId) {
      this.pushMobileHistory({ statusId, taskId: null, filtersOpen: false });
    },
    closeMobileStatus() {
      if (this.mobileStatusId !== null) this.closeMobileHistory();
    },
    openMobileTask(taskId) {
      this.pushMobileHistory({
        statusId: this.mobileStatusId,
        taskId,
        filtersOpen: false
      });
    },
    openMobileFilters() {
      this.pushMobileHistory({
        statusId: this.mobileStatusId,
        taskId: null,
        filtersOpen: true
      });
    },
    closeMobileSubpage() {
      if (this.mobileTaskId !== null || this.mobileFiltersOpen) {
        this.closeMobileHistory();
      }
    },
    async fetchInitialData() {
      const result = await this.$store.dispatch('task/tasks/fetchInitialData');
      if (!result.success) this.showNotification('error', result.message);
      if (
        result.success &&
        this.$store.getters['task/tasks/getFilters'].searchText
      ) {
        const searchResult = await this.$store.dispatch(
          'task/tasks/setSearchText',
          this.$store.getters['task/tasks/getFilters'].searchText
        );
        if (!searchResult.success && !searchResult.stale) {
          this.showNotification('error', searchResult.message);
        }
      }
    },
    turnOnLoading() {
      this.$store.commit('turnOnLoading');
    },
    turnOffLoading() {
      this.$store.commit('turnOffLoading');
    },
    showModal() {
      this.$store.dispatch('notification/showModal', {
        message: this.$t('tasks.deleteConfirm'),
        buttons: [
          { text: this.$t('common.yes'), style: 'primary', action: '' },
          {
            text: this.$t('common.cancel'),
            style: 'secondary',
            action: () => this.$store.dispatch('notification/hideModal')
          }
        ]
      });
    },
    async handleUploadBatchTasks(payload) {
      try {
        const result = await this.$store.dispatch(
          'task/tasks/createTaskBatch',
          payload
        );

        if (result.success) {
          this.showNotification('success', result.message);
        } else {
          this.showNotification('error', result.message);
        }
      } catch (error) {
        this.showNotification('error', error.message || error);
      }

      this.$store.commit('closeCreateTaskBatchModal');
      this.turnOffLoading();
    },
    async handleCreateTask(payload) {
      try {
        const result = await this.$store.dispatch(
          'task/tasks/createTask',
          payload
        );

        if (result.success) {
          this.showNotification('success', result.message);
        } else {
          this.showNotification('error', result.message);
        }
      } catch (error) {
        this.showNotification('error', error.message || error);
      }
    },
    showNotification($type, $message) {
      this.$store.dispatch('notification/addNotification', {
        type: $type,
        message: $message,
        timeout: 5000
      });
    }
  }
};
</script>

<style scoped>
.task-status-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 12px;
}

.task-status-card {
  padding: 16px;
  min-width: 0;
}

.task-status-card__title {
  font-weight: 600;
  overflow-wrap: anywhere;
}

.task-status-card__count {
  font-size: 28px;
  font-weight: 700;
  line-height: 1.4;
}
</style>

<style>
.theme--dark .v-dialog.mobile-task-dialog {
  background-color: #1e1e1e !important;
}
</style>
