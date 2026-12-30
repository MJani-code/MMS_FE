<template>
  <component
    :is="mobile ? 'div' : 'v-expansion-panel'"
    class="accordion"
    :style="mobile ? null : { borderLeft: '4px solid ' + statusColor }"
  >
    <v-expansion-panel-header v-if="!mobile">
      {{ title }}
      <span class="text-left ml-2">{{ serverItemsLength }}</span>
    </v-expansion-panel-header>
    <component :is="mobile ? 'div' : 'v-expansion-panel-content'">
      <TableField
        :statusId="statusId"
        :isLoading="isLoading"
        :tasks="loadedTasks"
        :headers="headers"
        :statuses="statuses"
        :fees="fees"
        :allowedStatuses="allowedStatuses"
        :locationTypes="locationTypes"
        :taskTypes="taskTypes"
        :responsibles="responsibles"
        :lockerSerials="lockerSerials"
        :companies="companies"
        :priorities="priorities"
        :server-items-length="serverItemsLength"
        :page="page"
        :items-per-page="itemsPerPage"
        :mobile="mobile"
        :mobile-task-id="mobileTaskId"
        :mobile-filters-open="mobileFiltersOpen"
        @update:page="handlePageChange"
        @update:items-per-page="handleItemsPerPageChange"
        @update:sort="handleSortChange"
        @update:filters="handleFiltersChange"
        @updateLockerData="updateLockerData"
        @bulkUpdateLockerData="bulkUpdateLockerData"
        @addFee="addFee"
        @addLocker="addLocker"
        @deleteFee="deleteFee"
        @removeLocker="removeLocker"
        @downloadTig="downloadTig"
        @downloadTasks="downloadTasks"
        @verifyLocker="verifyLocker"
        @deletePhoto="deletePhoto"
        @open-mobile-task="$emit('open-mobile-task', $event)"
        @close-mobile-task="$emit('close-mobile-task')"
        @open-mobile-filters="$emit('open-mobile-filters')"
        @close-mobile-filters="$emit('close-mobile-filters')"
      />
    </component>
  </component>
</template>

<script>
import { mapGetters } from 'vuex';
import {
  VExpansionPanel,
  VExpansionPanelContent
} from 'vuetify/lib/components/VExpansionPanel';

export default {
  components: {
    VExpansionPanel,
    VExpansionPanelContent,
    TableField: () => import('./TableField.vue')
  },
  props: {
    title: String,
    statusId: [String, Number],
    isExpanded: Boolean,
    mobile: Boolean,
    mobileTaskId: {
      type: [String, Number],
      default: null
    },
    mobileFiltersOpen: Boolean,
    statusColor: {
      type: String,
      default: '#ccc'
    },
    serverItemsLength: {
      type: Number,
      default: 0
    },
    headers: Array,
    statuses: Array,
    fees: Array,
    allowedStatuses: Array,
    locationTypes: Array,
    taskTypes: Array,
    responsibles: Array,
    lockerSerials: Array,
    companies: Array,
    priorities: Array
  },
  data: () => ({
    page: 1,
    itemsPerPage: 10,
    sortBy: null,
    sortDesc: false,
    filters: {}
  }),
  computed: {
    ...mapGetters('task/tasks', ['getTasksForStatus', 'isStatusLoading']),

    loadedTasks() {
      const tasks = this.getTasksForStatus(this.statusId);
      return JSON.parse(JSON.stringify(tasks));
    },

    isLoading() {
      return this.isStatusLoading(this.statusId);
    },

    searchText() {
      return this.$store.getters['task/tasks/getFilters'].searchText;
    },

    dataRevision() {
      return this.$store.state.task.tasks.dataRevision;
    }
  },
  watch: {
    isExpanded(expanded) {
      if (expanded) this.loadTasksForStatus();
    },
    searchText() {
      this.page = 1;
      if (this.isExpanded) this.loadTasksForStatus();
    },
    dataRevision() {
      if (this.isExpanded) this.loadTasksForStatus();
    }
  },
  mounted() {
    if (this.isExpanded) this.loadTasksForStatus();
  },
  methods: {
    async loadTasksForStatus() {
      const result = await this.$store.dispatch('task/tasks/fetchTask', {
        statusId: this.statusId,
        page: this.page,
        itemsPerPage: this.itemsPerPage,
        sortBy: this.sortBy,
        sortDesc: this.sortDesc,
        filters: this.filters
      });

      if (result.success) {
        const lastPage = Math.max(
          1,
          Math.ceil(result.totalCount / this.itemsPerPage)
        );
        if (this.page > lastPage) {
          this.page = lastPage;
          return this.loadTasksForStatus();
        }
        this.$emit('tasksLoaded', {
          statusId: this.statusId,
          tasks: this.loadedTasks
        });
      } else if (!result.stale) {
        this.showNotification('error', result.message);
      }
    },

    async refreshTasks() {
      if (this.isExpanded) {
        await this.loadTasksForStatus();
      }
    },

    async handlePageChange(newPage) {
      if (this.page === newPage) return;
      this.page = newPage;
      if (this.isExpanded) {
        await this.loadTasksForStatus();
      }
    },

    async handleItemsPerPageChange(newItemsPerPage) {
      if (this.itemsPerPage === newItemsPerPage) return;
      this.itemsPerPage = newItemsPerPage;
      this.page = 1;
      if (this.isExpanded) {
        await this.loadTasksForStatus();
      }
    },

    async handleSortChange({ sortBy, sortDesc }) {
      this.sortBy = sortBy || null;
      this.sortDesc = Boolean(sortDesc);
      this.page = 1;

      if (this.isExpanded) {
        await this.loadTasksForStatus();
      }
    },

    async handleFiltersChange(filters) {
      this.filters = filters;
      this.page = 1;
      if (this.isExpanded) await this.loadTasksForStatus();
    },

    // async updateTask(payload) {
    //   const result = await this.$store.dispatch('task/tasks/updateTask', {
    //     ...payload,
    //     statusId: this.statusId
    //   });
    //   if (!result.success) {
    //     this.showNotification('error', result.message);
    //   }
    // },

    async addFee(payload) {
      const result = await this.$store.dispatch('task/tasks/addFee', {
        ...payload,
        statusId: this.statusId
      });

      if (!result.success) {
        this.showNotification('error', result.message);
      }
    },

    async addLocker(payload) {
      const result = await this.$store.dispatch('task/tasks/addLocker', {
        ...payload,
        statusId: this.statusId
      });

      if (result.success) {
        this.showNotification('success', result.data.message);
      } else {
        this.showNotification('error', result.message);
      }
    },

    async removeLocker(payload) {
      const result = await this.$store.dispatch('task/tasks/removeLocker', {
        ...payload,
        statusId: this.statusId
      });

      if (!result.success) {
        this.showNotification('error', result.message);
      }
    },

    async deleteFee(payload) {
      const result = await this.$store.dispatch('task/tasks/deleteFee', {
        ...payload,
        statusId: this.statusId
      });

      if (!result.success) {
        this.showNotification('error', result.message);
      }
    },

    async deletePhoto(payload) {
      this.$store.dispatch('notification/hideModal');

      const result = await this.$store.dispatch('task/tasks/deletePhoto', {
        ...payload,
        statusId: this.statusId
      });

      if (result.success) {
        this.showNotification('success', result.message);
      } else {
        this.showNotification('error', result.message);
      }
    },

    async updateLockerData(payload) {
      const result = await this.$store.dispatch('task/tasks/updateTaskLocker', {
        ...payload,
        statusId: this.statusId
      });

      if (!result.success) {
        this.showNotification('error', result.message);
      }
    },

    bulkUpdateLockerData(data) {
      this.$emit('bulkUpdateLockerData', { ...data, statusId: this.statusId });
    },

    async downloadTig(data) {
      const result = await this.$store.dispatch('task/tasks/downloadTig', {
        ...data,
        statusId: this.statusId
      });

      if (!result.success) {
        this.showNotification('error', result.message);
      }
    },

    async downloadTasks(data) {
      const result = await this.$store.dispatch('task/tasks/downloadTasks', {
        ...data,
        statusId: this.statusId
      });

      if (!result.success) {
        this.showNotification('error', result.message);
      }
    },

    async verifyLocker(payload) {
      const result = await this.$store.dispatch('task/tasks/verifyLocker', {
        ...payload
      });

      if (!result.success) {
        this.showNotification('error', result.message);
      }
    },

    showNotification(type, message) {
      this.$store.dispatch('notification/addNotification', {
        type: type,
        message: message,
        timeout: 5000
      });
    }
  }
};
</script>

<style>
.accordion {
  margin-bottom: 10px;
}
.custom-border {
  border-left: 4px solid #42b983; /* Állítsd be a kívánt színt és vastagságot */
}
</style>
