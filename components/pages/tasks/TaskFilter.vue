<template>
  <div class="task-filter">
    <div class="task-filter__actions">
      <AddTaskField
        v-if="
          $store.getters['hasPermission']('3') &&
          $store.getters['hasPermission']('14')
        "
        class="task-filter__add"
        @uploadBatchTasks="uploadBatchTasks"
        @createTask="createTask"
      />
      <DownloadField
        v-if="$store.getters['hasPermission']('25')"
        @downloadPoints="downloadPoints"
      />
    </div>
    <div class="task-filter__search">
      <SearchField @search="search" />
    </div>
  </div>
</template>

<script>
import SearchField from '@/components/Fields/SearchField.vue';
import AddTaskField from '../../Fields/AddTaskField.vue';
import DownloadField from '../../Fields/DownloadField.vue';

export default {
  components: { SearchField, AddTaskField, DownloadField },
  props: {
    tasks: {
      type: Array,
      default: () => []
    },
    downloadNewPoints: {
      type: Function,
      default: () => {}
    }
  },
  methods: {
    search(data) {
      this.$emit('searchedValue', data);
    },
    openCreateTaskBatchModal() {
      //this.$refs.childModal.open();
      this.$store.commit('openCreateTaskBatchModal');
    },
    openCreateTaskModal() {
      this.$store.commit('openCreateTaskModal');
    },
    uploadBatchTasks(files) {
      this.$store.commit('turnOnLoading');
      this.$emit('uploadBatchTasks', files);
    },
    createTask(data) {
      this.$emit('createTask', data);
    },
    async downloadPoints() {
      //Körbejárni a tasks-ot és a megfelelő elemeket kigyűjteni
      const filteredTasks = this.tasks.filter((task) => {
        // Példa feltételek
        return (
          (task.status_exohu_id === 6 ||
            task.status_exohu_id === 9 ||
            task.status_exohu_id === 10) &&
          task.isActiveInAdmin == false &&
          task.box_id == task.pointId &&
          task.lockers.length > 0 &&
          task.lockers.every((locker) => locker.is_registered === 1) &&
          task.lockers.every((locker) => locker.is_active === 1) &&
          task.lockers.every((locker) => locker.fault === null)
        );
      });

      const response = await this.downloadNewPoints(
        filteredTasks,
        this.$store.state.token
      );

      // Létrehozunk egy URL-t a blob-hoz
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'newPoints.xlsx');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }
};
</script>

<style scoped>
.task-filter {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding-top: 16px;
  margin-bottom: 16px;
}
.task-filter__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}
.task-filter__actions:empty {
  display: none;
}
.task-filter__actions >>> .container {
  width: auto;
  padding: 0;
}
.task-filter__add >>> .row {
  margin: 0;
}
.task-filter__search {
  flex: 1 1 260px;
  max-width: 400px;
  min-width: 0;
  margin-left: auto;
}
@media (max-width: 599px) {
  .task-filter__actions {
    width: 100%;
  }
  .task-filter__actions > * {
    flex: 1 1 140px;
    min-width: 0;
  }
  .task-filter__actions >>> .container,
  .task-filter__actions >>> .v-btn {
    width: 100%;
  }
  .task-filter__search {
    flex-basis: 100%;
    max-width: none;
  }
}
</style>
