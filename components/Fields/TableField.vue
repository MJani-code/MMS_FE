<template>
  <div>
    <div v-if="mobile" class="mobile-task-list">
      <div class="d-flex align-center mb-3" style="gap: 8px">
        <v-btn outlined @click="$emit('open-mobile-filters')">
          <v-icon left>mdi-filter-variant</v-icon>
          {{ $t('tasks.filterPanel') }}
        </v-btn>
        <v-select
          :value="sortBy"
          :items="sortableHeaders.filter((header) => header.sortable)"
          item-text="text"
          item-value="value"
          :label="$t('tasks.mobile.sort')"
          clearable
          dense
          outlined
          hide-details
          @change="changeMobileSort"
        />
        <v-btn
          icon
          :aria-label="$t('tasks.mobile.sortDirection')"
          @click="toggleMobileSort"
        >
          <v-icon>{{
            sortDesc ? 'mdi-sort-descending' : 'mdi-sort-ascending'
          }}</v-icon>
        </v-btn>
      </div>
      <div v-if="selected.length" class="mb-3 text--secondary">
        {{ $t('tasks.mobile.selected', { count: selected.length }) }}
        <v-btn text small @click="selected = []">{{
          $t('tasks.mobile.clearSelection')
        }}</v-btn>
      </div>
      <v-progress-linear v-if="isLoading" indeterminate color="primary" />
      <v-alert v-else-if="!tasks.length" type="info" text>
        {{ $t('tasks.noData') }}
      </v-alert>
      <v-card
        v-for="item in tasks"
        :key="item.id"
        class="mb-3 mobile-task-card"
        outlined
      >
        <div class="d-flex align-start">
          <v-checkbox
            :input-value="isTaskSelected(item)"
            :aria-label="$t('tasks.mobile.selectTask', { id: item.id })"
            class="mt-0 mr-2"
            hide-details
            @change="selectMobileTask(item, $event)"
          />
          <button
            type="button"
            class="mobile-task-card__content"
            @click="openMobileTask(item)"
          >
            <div class="d-flex justify-space-between align-center">
              <strong class="mobile-task-card__name">{{
                item.name || item.box_id || '#' + item.id
              }}</strong>
              <v-icon>mdi-chevron-right</v-icon>
            </div>
            <div class="text--secondary mt-1">#{{ item.id }}</div>
            <div v-if="item.zip || item.city || item.address" class="mt-2">
              <v-icon small>mdi-map-marker-outline</v-icon>
              {{
                [item.zip, item.city, item.address].filter(Boolean).join(' ')
              }}
            </div>
            <div v-if="item.box_id" class="mt-1 text--secondary">
              {{ $t('tasks.filters.boxId') }}: {{ item.box_id }}
            </div>
            <div v-if="item.planned_delivery_date" class="mt-1 text--secondary">
              <v-icon small>mdi-calendar-outline</v-icon>
              {{ item.planned_delivery_date }}
            </div>
          </button>
        </div>
      </v-card>
      <div class="d-flex align-center justify-space-between">
        <span>{{
          $t('tasks.mobile.total', { count: serverItemsLength })
        }}</span>
        <v-select
          :value="itemsPerPage"
          :items="[5, 10, 15, 25, 50, 100]"
          :label="$t('tasks.mobile.perPage')"
          class="mobile-task-list__page-size"
          dense
          outlined
          hide-details
          @change="$emit('update:items-per-page', $event)"
        />
      </div>
      <v-pagination
        v-if="serverItemsLength > itemsPerPage"
        :value="page"
        :length="Math.ceil(serverItemsLength / itemsPerPage)"
        :total-visible="5"
        class="mt-3"
        @input="$emit('update:page', $event)"
      />
      <v-btn
        v-if="
          tasks.length &&
          tasks[0].status_exohu_id === 9 &&
          $store.getters['hasPermission']('21')
        "
        color="primary"
        class="mt-3 mr-2"
        @click="downloadTig"
        >{{ $t('tasks.downloadTig') }}</v-btn
      >
      <v-btn
        v-if="
          tasks.length &&
          tasks[0].status_exohu_id === 6 &&
          $store.getters['hasPermission']('24')
        "
        color="primary"
        class="mt-3"
        @click="downloadTasks"
        >{{ $t('tasks.downloadTasks') }}</v-btn
      >
      <MobileTaskFilters
        :value="mobileFiltersOpen"
        :headers="headers"
        :filters="filters"
        :priorities="priorities"
        :task-types="taskTypes"
        :location-types="locationTypes"
        :companies="companies"
        @input="setMobileFiltersOpen"
        @change="updateMobileFilter"
        @close="flushMobileFilters"
      />
    </div>
    <component
      :is="mobile ? 'v-dialog' : 'div'"
      :value="mobile ? mobileTaskId !== null : undefined"
      :fullscreen="mobile"
      :hide-overlay="mobile"
      :transition="mobile ? false : undefined"
      :content-class="mobile ? 'mobile-task-dialog' : undefined"
      @input="!$event && closeMobileTask()"
    >
      <component :is="mobile ? 'v-card' : 'div'" v-if="!mobile || mobileTask">
        <v-toolbar v-if="mobile" color="primary" dark>
          <v-btn
            icon
            :aria-label="$t('tasks.mobile.close')"
            @click="closeMobileTask"
          >
            <v-icon>mdi-arrow-left</v-icon>
          </v-btn>
          <v-toolbar-title>{{
            mobileTask.name || '#' + mobileTask.id
          }}</v-toolbar-title>
        </v-toolbar>
        <v-data-table
          :loading="isLoading"
          v-model="selected"
          :expanded.sync="expandedChildRows"
          :headers="sortableHeaders"
          :items="mobile ? [mobileTask] : tasks"
          :server-items-length="mobile ? 1 : serverItemsLength"
          :page="mobile ? 1 : page"
          :items-per-page="mobile ? 1 : itemsPerPage"
          :mobile-breakpoint="mobile ? 10000 : 600"
          :hide-default-footer="mobile"
          :footer-props="{ 'items-per-page-options': [5, 10, 15, 25, 50, 100] }"
          @update:page="!mobile && $emit('update:page', $event)"
          @update:items-per-page="
            !mobile && $emit('update:items-per-page', $event)
          "
          @update:options="handleOptionsUpdate"
          @item-expanded="onItemExpanded($event, $event.item.box_id)"
          fixed-header
          :show-expand="!mobile"
          :show-select="!mobile"
          item-key="id"
          :item-class="tableClass"
          :class="{ 'mobile-task-detail': mobile }"
          class="elevation-1 custom-table"
        >
          <!-- FilterRow in Desktop view-->
          <template #[`body.prepend`]>
            <tr v-if="!mobile && !isMobile" class="filterRow">
              <!-- placeholder td for selection column -->
              <td></td>
              <td></td>
              <!-- real header cells -->
              <td v-for="(header, index) in headers" :key="index">
                <v-select
                  v-if="header.filterable && header.value === 'priorityId'"
                  v-model="filters[header.value]"
                  :items="priorities"
                  item-value="id"
                  item-text="name"
                  small-chips
                  solo
                  :placeholder="header.text"
                  hide-details="auto"
                  multiple
                  @input="scheduleFilter(header.value)"
                  @blur="flushFilter(header.value)"
                />
                <v-select
                  v-if="header.filterable && header.value === 'taskTypes'"
                  v-model="filters[header.value]"
                  :items="taskTypes"
                  item-value="id"
                  item-text="name"
                  small-chips
                  solo
                  :placeholder="header.text"
                  hide-details="auto"
                  multiple
                  @input="scheduleFilter(header.value)"
                  @blur="flushFilter(header.value)"
                />
                <v-text-field
                  v-if="header.filterable && header.value === 'zip'"
                  v-model="filters[header.value]"
                  :placeholder="header.text"
                  solo
                  hide-details="auto"
                  @input="scheduleFilter(header.value)"
                  @blur="flushFilter(header.value)"
                />
                <v-text-field
                  v-if="header.filterable && header.value === 'city'"
                  v-model="filters[header.value]"
                  :placeholder="header.text"
                  solo
                  hide-details="auto"
                  @input="scheduleFilter(header.value)"
                  @blur="flushFilter(header.value)"
                />
                <v-text-field
                  v-if="header.filterable && header.value === 'address'"
                  v-model="filters[header.value]"
                  :placeholder="header.text"
                  solo
                  hide-details="auto"
                  @input="scheduleFilter(header.value)"
                  @blur="flushFilter(header.value)"
                />
                <v-select
                  v-if="header.filterable && header.value === 'location_type'"
                  v-model="filters[header.value]"
                  :items="locationTypes"
                  item-value="id"
                  item-text="name"
                  small-chips
                  solo
                  :placeholder="header.text"
                  hide-details="auto"
                  multiple
                  @input="scheduleFilter(header.value)"
                  @blur="flushFilter(header.value)"
                />
                <v-text-field
                  v-if="
                    header.filterable &&
                    header.value === 'planned_delivery_date'
                  "
                  v-model="filters['planned_delivery_dateFrom']"
                  type="datetime-local"
                  class="datetime"
                  :label="$t('tasks.filters.fromPlanned')"
                  hide-details="auto"
                  @input="scheduleFilter(header.value + 'From')"
                  @blur="flushFilter(header.value + 'From')"
                />
                <v-text-field
                  v-if="
                    header.filterable &&
                    header.value === 'planned_delivery_date'
                  "
                  v-model="filters['planned_delivery_dateTo']"
                  type="datetime-local"
                  class="datetime"
                  :label="$t('tasks.filters.toPlanned')"
                  hide-details="auto"
                  @input="scheduleFilter(header.value + 'To')"
                  @blur="flushFilter(header.value + 'To')"
                />
                <v-text-field
                  v-if="header.filterable && header.value === 'delivery_date'"
                  v-model="filters['delivery_dateFrom']"
                  type="datetime-local"
                  class="datetime"
                  :label="$t('tasks.filters.fromActual')"
                  hide-details="auto"
                  @input="scheduleFilter(header.value + 'From')"
                  @blur="flushFilter(header.value + 'From')"
                />
                <v-text-field
                  v-if="header.filterable && header.value === 'delivery_date'"
                  v-model="filters['delivery_dateTo']"
                  type="datetime-local"
                  class="datetime"
                  :label="$t('tasks.filters.toActual')"
                  hide-details="auto"
                  @input="scheduleFilter(header.value + 'To')"
                  @blur="flushFilter(header.value + 'To')"
                />
                <v-select
                  v-if="header.filterable && header.value === 'responsibles'"
                  v-model="filters[header.value]"
                  :items="companies"
                  item-value="id"
                  item-text="name"
                  small-chips
                  solo
                  :placeholder="header.text"
                  hide-details="auto"
                  multiple
                  @input="scheduleFilter(header.value)"
                  @blur="flushFilter(header.value)"
                />
                <v-text-field
                  v-if="header.filterable && header.value === 'tof_shop_id'"
                  v-model="filters[header.value]"
                  :placeholder="header.text"
                  solo
                  hide-details="auto"
                  @input="scheduleFilter(header.value)"
                  @blur="flushFilter(header.value)"
                />
                <v-text-field
                  v-if="header.filterable && header.value === 'box_id'"
                  v-model="filters[header.value]"
                  :placeholder="header.text"
                  solo
                  hide-details="auto"
                  @input="scheduleFilter(header.value)"
                  @blur="flushFilter(header.value)"
                />
                <v-text-field
                  v-if="header.filterable && header.value === 'serial'"
                  v-model="filters[header.value]"
                  :placeholder="header.text"
                  solo
                  hide-details="auto"
                  @input="scheduleFilter(header.value)"
                  @blur="flushFilter(header.value)"
                />
                <v-text-field
                  v-if="header.filterable && header.value === 'createdBy'"
                  v-model="filters.createdBy"
                  :placeholder="header.text"
                  solo
                  hide-details="auto"
                  @input="scheduleFilter(header.value)"
                  @blur="flushFilter(header.value)"
                />
                <v-text-field
                  v-if="header.filterable && header.value === 'createdAt'"
                  v-model="filters['createdAtFrom']"
                  type="datetime-local"
                  class="datetime"
                  :label="$t('tasks.filters.fromCreatedAt')"
                  hide-details="auto"
                  @input="scheduleFilter(header.value + 'From')"
                  @blur="flushFilter(header.value + 'From')"
                />
                <v-text-field
                  v-if="header.filterable && header.value === 'createdAt'"
                  v-model="filters['createdAtTo']"
                  type="datetime-local"
                  class="datetime"
                  :label="$t('tasks.filters.toCreatedAt')"
                  hide-details="auto"
                  @input="scheduleFilter(header.value + 'To')"
                  @blur="flushFilter(header.value + 'To')"
                />
              </td>
            </tr>

            <!-- FilterRow in Mobile view-->
            <v-expansion-panels v-else-if="!mobile" v-model="filtersAccordion">
              <v-expansion-panel class="accordion">
                <v-expansion-panel-header>{{
                  $t('tasks.filterPanel')
                }}</v-expansion-panel-header>
                <v-expansion-panel-content>
                  <v-row>
                    <v-col cols="4" md="4" sm="2">
                      <v-select
                        v-model="filters['taskTypes']"
                        :items="taskTypes"
                        item-value="id"
                        item-text="name"
                        small-chips
                        solo
                        :placeholder="$t('tasks.filters.type')"
                        hide-details="auto"
                        multiple
                        @input="scheduleFilter('taskTypes')"
                        @blur="flushFilter('taskTypes')"
                      />
                    </v-col>
                    <v-col cols="4" md="4" sm="2">
                      <v-text-field
                        v-model="filters['zip']"
                        :placeholder="$t('tasks.filters.zip')"
                        solo
                        hide-details="auto"
                        @input="scheduleFilter('zip')"
                        @blur="flushFilter('zip')"
                      />
                    </v-col>
                    <v-col cols="4" md="4" sm="2">
                      <v-text-field
                        v-model="filters['city']"
                        :placeholder="$t('tasks.filters.city')"
                        solo
                        hide-details="auto"
                        @input="scheduleFilter('city')"
                        @blur="flushFilter('city')"
                      />
                    </v-col>
                  </v-row>
                  <v-row>
                    <v-col cols="4" md="4" sm="2">
                      <v-text-field
                        v-model="filters['tof_shop_id']"
                        :placeholder="$t('tasks.filters.tofShopId')"
                        solo
                        hide-details="auto"
                        @input="scheduleFilter('tof_shop_id')"
                        @blur="flushFilter('tof_shop_id')"
                      />
                    </v-col>
                    <v-col cols="4" md="4" sm="2">
                      <v-text-field
                        v-model="filters['box_id']"
                        :placeholder="$t('tasks.filters.boxId')"
                        solo
                        hide-details="auto"
                        @input="scheduleFilter('box_id')"
                        @blur="flushFilter('box_id')"
                      />
                    </v-col>
                    <v-col cols="12" md="4" sm="2">
                      <v-text-field
                        v-model="filters['serial']"
                        :placeholder="$t('tasks.filters.serial')"
                        solo
                        hide-details="auto"
                        @input="scheduleFilter('serial')"
                        @blur="flushFilter('serial')"
                      />
                    </v-col>
                  </v-row>
                  <v-row>
                    <v-col cols="6" md="4" sm="2">
                      <v-text-field
                        v-model="filters.planned_delivery_dateFrom"
                        type="datetime-local"
                        class="datetime"
                        :label="$t('tasks.filters.fromPlanned')"
                        hide-details="auto"
                        @input="scheduleFilter('planned_delivery_dateFrom')"
                        @blur="flushFilter('planned_delivery_dateFrom')"
                      />
                    </v-col>
                    <v-col cols="6" md="4" sm="2">
                      <v-text-field
                        v-model="filters.planned_delivery_dateTo"
                        type="datetime-local"
                        class="datetime"
                        :label="$t('tasks.filters.toPlanned')"
                        hide-details="auto"
                        @input="scheduleFilter('planned_delivery_dateTo')"
                        @blur="flushFilter('planned_delivery_dateTo')"
                      />
                    </v-col>
                  </v-row>
                  <v-row>
                    <v-col cols="6" md="4" sm="2">
                      <v-text-field
                        v-model="filters.delivery_dateFrom"
                        type="datetime-local"
                        class="datetime"
                        :label="$t('tasks.filters.fromActual')"
                        hide-details="auto"
                        @input="scheduleFilter('delivery_dateFrom')"
                        @blur="flushFilter('delivery_dateFrom')"
                      />
                    </v-col>
                    <v-col cols="6" md="4" sm="2">
                      <v-text-field
                        v-model="filters.delivery_dateTo"
                        type="datetime-local"
                        class="datetime"
                        :label="$t('tasks.filters.toActual')"
                        hide-details="auto"
                        @input="scheduleFilter('delivery_dateTo')"
                        @blur="flushFilter('delivery_dateTo')"
                      />
                    </v-col>
                  </v-row>
                  <v-row>
                    <v-col cols="12" md="4" sm="2">
                      <v-text-field
                        v-model="filters.createdBy"
                        :placeholder="$t('tasks.filters.createdBy')"
                        solo
                        hide-details="auto"
                        @input="scheduleFilter('createdBy')"
                        @blur="flushFilter('createdBy')"
                      />
                    </v-col>
                    <v-col cols="12" md="4" sm="2">
                      <v-text-field
                        v-model="filters.createdAtFrom"
                        type="datetime-local"
                        solo
                        hide-details="auto"
                        @input="scheduleFilter('createdAtFrom')"
                        @blur="flushFilter('createdAtFrom')"
                      />
                    </v-col>
                  </v-row>
                </v-expansion-panel-content>
              </v-expansion-panel>
            </v-expansion-panels>
          </template>

          <!-- Name -->
          <template #[`item.name`]="{ header, item }">
            <v-text-field
              v-model="item.name"
              solo
              hide-details="auto"
              class="partner_name"
              :disabled="isToDisable(header, item)"
              @change="
                updateTask(header, { id: item.location_id, value: item.name })
              "
            ></v-text-field>
          </template>

          <!-- Priority -->
          <template #[`item.priorityId`]="{ header, item }">
            <v-select
              v-model="item.priorityId"
              :items="priorities"
              item-value="id"
              item-text="name"
              small-chips
              solo
              hide-details="auto"
              :disabled="isToDisable(header, item)"
              @change="
                updateTask(header, { id: item.id, value: item.priorityId })
              "
            >
              <template #selection="{ item: selectedItem, index }">
                <v-chip
                  v-if="index === 0"
                  small
                  :style="{ 'background-color': selectedItem.color }"
                >
                  <span>{{ selectedItem.name }}</span>
                </v-chip>
              </template>
            </v-select>
          </template>

          <!-- Task Types -->
          <template #[`item.taskTypes`]="{ header, item }">
            <v-select
              v-model="item.taskTypes"
              :items="taskTypes"
              item-value="id"
              item-text="name"
              small-chips
              solo
              hide-details="auto"
              multiple
              :disabled="isToDisable(header, item)"
              @change="
                updateTask(header, { id: item.id, value: item.taskTypes })
              "
            >
              <template #selection="{ item: selectedItem }">
                <v-chip
                  small
                  :style="{ 'background-color': selectedItem.color }"
                  :disabled="isToDisable(header, item)"
                >
                  <span>{{ selectedItem.name }}</span>
                </v-chip>
              </template>
            </v-select>
          </template>

          <!-- Status Partner ID -->
          <template #[`item.status_partner_id`]="{ header, item }">
            <v-select
              v-model="item.status_partner_id"
              :items="statuses"
              item-value="id"
              item-text="name"
              small-chips
              solo
              hide-details="auto"
              item-color="primary"
              @change="
                updateTask(header, {
                  id: item.id,
                  value: item.status_partner_id
                })
              "
            >
              <template #selection="{ item: selectedItem, index }">
                <v-chip
                  v-if="index === 0"
                  small
                  :style="{ 'background-color': selectedItem.color }"
                >
                  <span>{{ selectedItem.name }}</span>
                </v-chip>
              </template>
            </v-select>
          </template>

          <!-- Status Exohu ID -->
          <template #[`item.status_exohu_id`]="{ header, item }">
            <v-select
              v-model="item.status_exohu_id"
              :items="
                getStatuses(item.status_exohu_id, isToDisable(header, item))
              "
              item-value="id"
              item-text="name"
              small-chips
              solo
              hide-details="auto"
              :disabled="isToDisable(header, item)"
              @change="
                updateTask(header, {
                  id: item.id,
                  value: item.status_exohu_id
                })
              "
            >
              <template #selection="{ item: selectedItem, index }">
                <v-chip
                  v-if="index === 0"
                  small
                  :style="{ 'background-color': selectedItem.color }"
                >
                  <span>{{ selectedItem.name }}</span>
                </v-chip>
              </template>
            </v-select>
          </template>

          <!-- Zip -->
          <template #[`item.zip`]="{ header, item }">
            <v-text-field
              v-model="item.zip"
              solo
              hide-details="auto"
              class="zip"
              :disabled="isToDisable(header, item)"
              @change="
                updateTask(header, { id: item.location_id, value: item.zip })
              "
            ></v-text-field>
          </template>

          <!-- City -->
          <template #[`item.city`]="{ header, item }">
            <v-text-field
              v-model="item.city"
              solo
              hide-details="auto"
              class="city"
              :disabled="isToDisable(header, item)"
              @change="
                updateTask(header, { id: item.location_id, value: item.city })
              "
            ></v-text-field>
          </template>

          <!-- Address -->
          <template #[`item.address`]="{ header, item }">
            <v-text-field
              v-model="item.address"
              solo
              hide-details="auto"
              class="address"
              :disabled="isToDisable(header, item)"
              @change="
                updateTask(header, {
                  id: item.location_id,
                  value: item.address
                })
              "
            ></v-text-field>
          </template>

          <!-- Delivery Date -->
          <template #[`item.delivery_date`]="{ header, item }">
            <v-text-field
              v-model="item.delivery_date"
              solo
              hide-details="auto"
              type="datetime-local"
              class="datetime"
              :disabled="isToDisable(header, item)"
              @change="
                updateTask(header, { id: item.id, value: item.delivery_date })
              "
            ></v-text-field>
          </template>

          <!-- Planned Delivery Date -->
          <template #[`item.planned_delivery_date`]="{ header, item }">
            <v-text-field
              v-model="item.planned_delivery_date"
              type="datetime-local"
              class="datetime"
              solo
              hide-details="auto"
              :disabled="isToDisable(header, item)"
              @change="
                updateTask(header, {
                  id: item.id,
                  value: item.planned_delivery_date
                })
              "
            ></v-text-field>
          </template>

          <!-- Location Type -->
          <template #[`item.location_type`]="{ header, item }">
            <v-select
              v-model="item.location_type"
              :items="locationTypes"
              item-value="id"
              item-text="name"
              small-chips
              solo
              hide-details="auto"
              :disabled="isToDisable(header, item)"
              @change="
                updateTask(header, {
                  id: item.location_id,
                  value: item.location_type
                })
              "
            >
              <template #selection="{ item: selectedItem, index }">
                <v-chip
                  v-if="index === 0"
                  small
                  :style="{ 'background-color': selectedItem.color }"
                  :disabled="isToDisable(header, item)"
                >
                  <span>{{ selectedItem.name }}</span>
                </v-chip>
              </template>
            </v-select>
          </template>

          <!-- Responsibles -->
          <template #[`item.responsibles`]="{ header, item }">
            <v-select
              v-model="item.responsibles"
              :items="responsibles"
              item-value="id"
              item-text="name"
              small-chips
              multiple
              solo
              hide-details="auto"
              deletable-chips
              :disabled="isToDisable(header, item)"
              @change="
                updateTask(header, { id: item.id, value: item.responsibles })
              "
            >
            </v-select>
          </template>

          <!-- Created By -->
          <template #[`item.createdBy`]="{ item }">
            <div class="createdBy">
              <v-chip color="primary">
                <v-avatar left>
                  <v-icon>mdi-account-circle</v-icon>
                </v-avatar>
                {{ item.createdBy }}
              </v-chip>
            </div>
          </template>

          <!-- Created At -->
          <template #[`item.createdAt`]="{ item }">
            <v-text-field
              v-model="item.createdAt"
              type="datetime-local"
              class="datetime"
              solo
              hide-details="auto"
              :disabled="true"
            ></v-text-field>
          </template>

          <!-- tofShopId -->
          <template #[`item.tof_shop_id`]="{ header, item }">
            <v-text-field
              v-model="item.tof_shop_id"
              solo
              hide-details="auto"
              class="tof_shop_id"
              :disabled="isToDisable(header, item)"
              @change="
                updateTask(header, {
                  id: item.location_id,
                  value: item.tof_shop_id
                })
              "
            >
              <template v-if="item.isActiveInAdmin == false" v-slot:append>
                <v-icon color="red"> mdi-cancel </v-icon>
              </template>
            </v-text-field>
          </template>

          <!-- box_id -->
          <template #[`item.box_id`]="{ header, item }">
            <v-text-field
              v-model="item.box_id"
              solo
              hide-details="auto"
              class="box_id"
              :disabled="isToDisable(header, item)"
              @change="
                updateTask(header, { id: item.location_id, value: item.box_id })
              "
            >
              <template
                v-if="item.box_id != item.pointId && item.pointId != null"
                v-slot:append
              >
                <v-icon color="red"> mdi-alert-circle </v-icon>
              </template>
            </v-text-field>
          </template>

          <!-- Serial -->
          <template #[`item.serial`]="{ header, item }">
            <v-combobox
              v-model="item.lockers"
              chips
              multiple
              solo
              :disabled="isToDisable(header, item)"
              @focus="getLengthOfSerials(item.lockers)"
              @change="addLocker(header, item)"
            >
              <template v-slot:selection="{ attrs, item, select, selected }">
                <v-chip
                  v-bind="attrs"
                  :input-value="selected"
                  :color="checkLockerCondition(item)"
                  close
                  @click="select"
                  @click:close="removeLocker(item)"
                  :disabled="isToDisable(header, item)"
                >
                  <v-icon v-if="item.fault" small> mdi-tools </v-icon>
                  <v-icon
                    small
                    class="mr-2"
                    @click.stop="copyToClipboard(item.serial)"
                  >
                    mdi-content-copy
                  </v-icon>
                  <strong>{{ item.serial }}</strong>
                </v-chip>
              </template>
            </v-combobox>
          </template>

          <!-- Footer -->
          <template v-if="!mobile" v-slot:footer>
            <v-btn
              v-if="
                tasks.length > 0 &&
                tasks[0].status_exohu_id === 9 &&
                $store.getters['hasPermission']('21')
              "
              color="primary"
              dark
              class="ma-2"
              @click="downloadTig"
            >
              {{ $t('tasks.downloadTig') }}
            </v-btn>
            <v-btn
              v-if="
                tasks.length > 0 &&
                tasks[0].status_exohu_id === 6 &&
                $store.getters['hasPermission']('24')
              "
              color="primary"
              dark
              class="ma-2"
              @click="downloadTasks"
            >
              {{ $t('tasks.downloadTasks') }}
            </v-btn>
          </template>

          <!-- FillExpandedField -->
          <template #expanded-item="{ item }">
            <TableExpandedField
              :item="item"
              :status-id="statusId"
              :mobile="mobile"
              :is-expanded="true"
              :headers="headers"
              :taskTypes="taskTypes"
              :lockerSerials="lockerSerials"
              :fees="fees"
              :rules="rules"
              @updateTask="updateTask"
              @addFee="addFee"
              @deleteFee="deleteFee"
              @verifyLocker="verifyLocker"
              @deletePhoto="deletePhoto"
            />
          </template>
        </v-data-table>
        <div v-if="mobile" class="mobile-task-detail__more">
          <v-btn
            block
            outlined
            color="primary"
            :aria-expanded="mobileDetailsOpen.toString()"
            @click="toggleMobileDetails"
          >
            <v-icon left>{{
              mobileDetailsOpen ? 'mdi-chevron-up' : 'mdi-chevron-down'
            }}</v-icon>
            {{ $t('tasks.mobile.details') }}
          </v-btn>
        </div>
        <TableExpandedField
          v-if="mobile && mobileDetailsOpen"
          :item="mobileTask"
          :status-id="statusId"
          :mobile="true"
          :headers="headers"
          :task-types="taskTypes"
          :locker-serials="lockerSerials"
          :fees="fees"
          :rules="rules"
          @updateTask="updateTask"
          @addFee="addFee"
          @deleteFee="deleteFee"
          @verifyLocker="verifyLocker"
          @deletePhoto="deletePhoto"
        />
      </component>
    </component>
  </div>
</template>

<script>
import { VCard } from 'vuetify/lib/components/VCard';
import { VDialog } from 'vuetify/lib/components/VDialog';
import TableExpandedField from './TableExpandedField.vue';
import MobileTaskFilters from './MobileTaskFilters.vue';

export default {
  components: { VCard, VDialog, TableExpandedField, MobileTaskFilters },
  props: {
    mobile: Boolean,
    mobileTaskId: {
      type: [String, Number],
      default: null
    },
    mobileFiltersOpen: Boolean,
    statusId: {
      type: [String, Number],
      required: true
    },
    tasks: {
      type: Array,
      required: true
    },
    headers: {
      type: Array,
      required: true
    },
    statuses: {
      type: Array,
      required: true
    },
    fees: {
      type: Array
    },
    allowedStatuses: {
      type: Array,
      required: true
    },
    locationTypes: {
      type: Array,
      required: true
    },
    companies: {
      type: Array,
      required: true
    },
    taskTypes: {
      type: Array,
      required: true
    },
    lockerSerials: {
      type: Array
    },
    responsibles: {
      type: Array,
      required: true
    },
    priorities: {
      type: Array,
      required: true
    },
    isLoading: {
      type: Boolean,
      default: false
    },
    serverItemsLength: {
      type: Number,
      default: 0
    },
    page: {
      type: Number,
      default: 1
    },
    itemsPerPage: {
      type: Number,
      default: 10
    }
  },
  data() {
    return {
      serials: [],
      filters: {},
      filterTimers: {},
      lastSubmittedFilters: {},
      selected: [],
      taskFiles: [],
      filtersAccordion: [],
      sortBy: null,
      sortDesc: false,
      rules: [
        (value) =>
          !value ||
          value.size < 20000000 ||
          'Avatar size should be less than 20 MB!'
      ],
      isMobile: false,
      mobileDetailsOpen: false,
      expandedChildRows: []
    };
  },
  computed: {
    mobileTask() {
      return this.tasks.find((item) => item.id === this.mobileTaskId);
    },
    sortableHeaders() {
      const supported = [
        'id',
        'name',
        'city',
        'zip',
        'address',
        'box_id',
        'tof_shop_id',
        'status_exohu_id',
        'status_by_exohu_id',
        'status_exohu',
        'location_type',
        'planned_delivery_date',
        'delivery_date',
        'createdAt',
        'createdBy'
      ];
      return this.headers.map((header) => ({
        ...header,
        sortable: header.sortable !== false && supported.includes(header.value)
      }));
    }
  },
  mounted() {
    this.checkMobile();
    window.addEventListener('resize', this.checkMobile);
  },
  watch: {
    tasks() {
      this.validateMobileTask();
    },
    mobileTaskId() {
      this.mobileDetailsOpen = false;
      this.expandedChildRows = [];
      this.validateMobileTask();
    },
    isLoading(loading) {
      if (!loading) this.validateMobileTask();
    },
    mobileFiltersOpen(open) {
      if (!open) this.flushMobileFilters();
    }
  },
  beforeDestroy() {
    if (this.mobileFiltersOpen) this.flushMobileFilters();
    Object.values(this.filterTimers).forEach((timer) => clearTimeout(timer));
    this.filterTimers = {};
    window.removeEventListener('resize', this.checkMobile);
  },
  methods: {
    validateMobileTask() {
      if (this.mobileTaskId !== null && !this.mobileTask && !this.isLoading) {
        this.closeMobileTask();
      }
    },
    openMobileTask(item) {
      this.mobileDetailsOpen = false;
      this.expandedChildRows = [];
      this.$emit('open-mobile-task', item.id);
    },
    closeMobileTask() {
      this.mobileDetailsOpen = false;
      this.expandedChildRows = [];
      this.$emit('close-mobile-task');
    },
    toggleMobileDetails() {
      this.mobileDetailsOpen = !this.mobileDetailsOpen;
      if (this.mobileDetailsOpen) {
        this.onItemExpanded(
          { item: this.mobileTask, value: true },
          this.mobileTask.box_id
        );
      }
    },
    isTaskSelected(item) {
      return this.selected.some((selected) => selected.id === item.id);
    },
    selectMobileTask(item, selected) {
      this.selected = selected
        ? [...this.selected.filter((entry) => entry.id !== item.id), item]
        : this.selected.filter((entry) => entry.id !== item.id);
    },
    changeMobileSort(value) {
      this.handleOptionsUpdate({ sortBy: value, sortDesc: this.sortDesc });
    },
    toggleMobileSort() {
      if (this.sortBy) {
        this.handleOptionsUpdate({
          sortBy: this.sortBy,
          sortDesc: !this.sortDesc
        });
      }
    },
    updateMobileFilter({ key, value }) {
      this.$set(this.filters, key, value);
      this.scheduleFilter(key);
    },
    flushMobileFilters() {
      Object.keys(this.filterTimers).forEach((key) => {
        if (this.filterTimers[key]) this.flushFilter(key);
      });
    },
    setMobileFiltersOpen(open) {
      if (!open) this.flushMobileFilters();
      if (!open && this.mobileFiltersOpen) this.$emit('close-mobile-filters');
    },
    onItemExpanded({ item, value }, boxId) {
      //Ha expanded akkor lekéri a képeket, ha collapsed akkor nem kell
      if (value === true && item?.lockers?.[0]?.brand === 'Direct4Me') {
        this.$store.dispatch('task/tasks/getD4meLocationPhotos', {
          boxId,
          taskId: item?.id,
          statusId: item?.status_exohu_id
        });
      }
    },
    normalizeSortBy(value) {
      if (Array.isArray(value)) {
        return value.length ? value[0] : null;
      }
      return value || null;
    },
    normalizeSortDesc(value) {
      if (Array.isArray(value)) {
        return value.length ? Boolean(value[0]) : false;
      }
      return Boolean(value);
    },
    handleOptionsUpdate(options) {
      if (this.mobile && Array.isArray(options?.sortBy)) return;
      const nextSortBy = this.normalizeSortBy(options?.sortBy);
      const nextSortDesc = this.normalizeSortDesc(options?.sortDesc);

      if (this.sortBy === nextSortBy && this.sortDesc === nextSortDesc) {
        return;
      }

      this.sortBy = nextSortBy;
      this.sortDesc = nextSortDesc;
      this.$emit('update:sort', {
        sortBy: this.sortBy,
        sortDesc: this.sortDesc
      });
    },
    scheduleFilter(headerValue) {
      if (this.filterTimers[headerValue]) {
        clearTimeout(this.filterTimers[headerValue]);
      }

      this.filterTimers[headerValue] = setTimeout(() => {
        this.flushFilter(headerValue);
      }, 2000);
    },
    flushFilter(headerValue) {
      if (this.filterTimers[headerValue]) {
        clearTimeout(this.filterTimers[headerValue]);
        this.filterTimers[headerValue] = null;
      }

      const value = this.filters[headerValue] ?? '';
      const hasLastSubmitted = Object.prototype.hasOwnProperty.call(
        this.lastSubmittedFilters,
        headerValue
      );

      if (!hasLastSubmitted && value === '') {
        return;
      }

      if (
        hasLastSubmitted &&
        JSON.stringify(this.lastSubmittedFilters[headerValue]) ===
          JSON.stringify(value)
      ) {
        return;
      }

      this.lastSubmittedFilters = {
        ...this.lastSubmittedFilters,
        [headerValue]: Array.isArray(value) ? [...value] : value
      };
      this.$emit('update:filters', { ...this.lastSubmittedFilters });
    },
    checkLockerCondition(locker) {
      if (
        locker.fault ||
        locker.is_registered === 0 ||
        locker.is_active === 0 ||
        locker.privateKey1Error === 1
      ) {
        return 'error';
      } else {
        return 'success';
      }
    },
    copyToClipboard(text) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          this.showNotification(
            'success',
            this.$t('tasks.table.copiedToClipboard')
          );
        })
        .catch((err) => {
          this.showNotification('error', err);
        });
    },
    getStatuses(statusId, isSelectionDisabled) {
      if (!isSelectionDisabled) {
        return this.allowedStatuses;
      } else {
        return this.statuses;
      }
    },
    isToDisable(header, item) {
      // Ha van kiválasztott elem akkor minden mező le van tiltva kivéve az engedélyezetteket
      const notToDisableHeaders = ['status_exohu_id'];
      if (
        this.selected.length > 0 &&
        !notToDisableHeaders.includes(header.value)
      ) {
        return true;
      }

      if (
        item.status_exohu_id === 10 &&
        !this.$store.getters['hasPermission']('7')
      ) {
        return true;
      }
      if (
        item.status_exohu_id === 9 &&
        !this.$store.getters['hasPermission']('8')
      ) {
        return true;
      }
      if (
        item.status_exohu_id === 9 &&
        !this.$store.getters['hasPermission']('21')
      ) {
        return true;
      }
      if (
        header.value === 'box_id' &&
        !this.$store.getters['hasPermission']('15')
      ) {
        return true;
      }
      if (
        header.value === 'tof_shop_id' &&
        !this.$store.getters['hasPermission']('16')
      ) {
        return true;
      }
      if (
        header.value === 'priorityId' &&
        !this.$store.getters['hasPermission']('36')
      ) {
        return true;
      }
    },
    async updateTask(header, selectedItem) {
      let color = '';
      let status_exohu = null;
      if (header.dbColumn === 'status_by_exohu_id') {
        const selectedStatus = this.allowedStatuses.find(
          (status) => status.id === selectedItem['value']
        );
        color = selectedStatus.color;
        status_exohu = selectedStatus.name;
      }

      //Ha dátumot alaphelyzetbe állítjuk a backendnek 0000-00-00 00:00:00 formátumban kell elküldeni
      if (
        header.dbColumn === 'delivery_date' &&
        selectedItem[header.dbColumn] === ''
      ) {
        selectedItem[header.dbColumn] = '0000-00-00 00:00:00';
      }
      if (
        header.dbColumn === 'planned_delivery_date' &&
        selectedItem[header.dbColumn] === ''
      ) {
        selectedItem[header.dbColumn] = '0000-00-00 00:00:00';
      }
      // Ha több elem van kiválasztva akkor egy bulk frissítést hajtunk végre
      if (this.selected.length > 0) {
        const response = await this.$store.dispatch(
          'task/tasks/bulkUpdateTask',
          {
            taskIds: this.selected.map((item) => item.id),
            column: header.dbColumn,
            value: selectedItem['value'],
            color: color,
            status_exohu: status_exohu
          }
        );
        if (!response.success) {
          this.showNotification('error', response.message);
        } else {
          this.showNotification(
            'success',
            this.$t('tasks.table.bulkUpdateSuccess', {
              count: this.selected.length
            })
          );
          this.selected = [];
        }
        return;
      }

      const response = await this.$store.dispatch('task/tasks/updateTask', {
        id: selectedItem.id,
        statusId: this.statusId,
        dbTable: header.dbTable,
        dbColumn: header.dbColumn,
        column: header.dbColumn,
        value: selectedItem['value'],
        color: color,
        status_exohu: status_exohu
      });
      if (!response.success) this.showNotification('error', response.message);
    },
    addLocker(header, item) {
      this.$store.dispatch('task/tasks/addLocker', {
        task_id: item.id,
        tof_shop_id: item.tof_shop_id,
        task_locations_id: item.location_id,
        dbTable: header.dbTable,
        dbColumn: header.dbColumn,
        value: item.lockers.slice(-1)[0]
      });
    },
    getLengthOfSerials(value) {
      if (value != undefined) {
        const lockerSerialsLengths = value.length;
        this.lockerSerialsLengths = lockerSerialsLengths;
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
    addFee(data) {
      this.$emit('addFee', data);
    },
    downloadTig() {
      this.$emit('downloadTig');
    },
    downloadTasks() {
      this.$emit('downloadTasks');
    },
    deleteFee(data) {
      this.$emit('deleteFee', data);
    },
    deletePhoto(data) {
      this.$emit('deletePhoto', data);
    },
    verifyLocker(locker) {
      this.$emit('verifyLocker', locker.data);
    },
    tableClass() {
      return 'table-row';
    },
    checkMobile() {
      this.isMobile = window.innerWidth <= 480;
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

<style lang="scss">
.mobile-task-list__page-size {
  max-width: 120px;
}
.mobile-task-card {
  padding: 14px;
}
.mobile-task-card__content {
  flex: 1;
  min-width: 0;
  text-align: left;
  overflow-wrap: anywhere;
}
.mobile-task-card__name {
  font-size: 15px;
}
.mobile-task-detail tr.table-row td:nth-child(-n + 3) {
  position: static !important;
}
.mobile-task-detail .v-data-table-header-mobile {
  display: none;
}
.mobile-task-detail .v-data-table__mobile-row {
  height: auto;
  padding: 8px 16px !important;
  flex-direction: column;
  align-items: stretch;
}
.mobile-task-detail .v-data-table__mobile-row__cell {
  width: 100%;
  min-width: 0;
  text-align: left;
}
.mobile-task-detail__more {
  padding: 16px;
}
td.text-start .v-input__slot {
  box-shadow: none !important;
}

.zip,
.tof_shop_id,
.createdBy,
.box_id {
  min-width: 100px !important;
}

.city {
  min-width: 120px !important;
}

.address,
.partner_name {
  min-width: 200px !important;
}
thead.v-data-table-header th:nth-child(1),
thead.v-data-table-header th:nth-child(2),
thead.v-data-table-header th:nth-child(3) {
  position: sticky !important;
  z-index: 20 !important;
}
thead.v-data-table-header th:nth-child(1) {
  left: 0 !important;
}
thead.v-data-table-header th:nth-child(2) {
  left: 40px !important;
}
thead.v-data-table-header th:nth-child(3) {
  left: 80px !important;
}
.theme--light thead.v-data-table-header th:nth-child(1),
.theme--light thead.v-data-table-header th:nth-child(2),
.theme--light thead.v-data-table-header th:nth-child(3) {
  background: white !important;
}
tr.table-row td:nth-child(1),
tr.table-row td:nth-child(2),
tr.table-row td:nth-child(3) {
  position: sticky !important;
  z-index: 1;
}
.theme--dark tr.table-row td:nth-child(1) {
  left: 0;
}
.theme--light tr.table-row td:nth-child(1) {
  left: 0;
  background: white;
}
.theme--dark tr.table-row td:nth-child(2) {
  left: 40px;
}
.theme--light tr.table-row td:nth-child(2) {
  left: 40px;
  background: white;
}
.theme--light tr.table-row td:nth-child(3) {
  left: 80px;
  background: white;
}
tr.filterRow td:nth-child(1),
tr.filterRow td:nth-child(2),
tr.filterRow td:nth-child(3) {
  position: sticky;
  z-index: 1;
}
tr.filterRow td:nth-child(1) {
  left: 0;
}
tr.filterRow td:nth-child(2) {
  left: 40px;
}
tr.filterRow td:nth-child(3) {
  left: 80px;
}
.theme--dark tr.table-row td:nth-child(1),
.theme--dark tr.table-row td:nth-child(2),
.theme--dark tr.table-row td:nth-child(3) {
  background: #1e1e1e; /* Állítsd be a háttérszínt sötét témához */
}
.theme--dark tr.filterRow td:nth-child(1),
.theme--dark tr.filterRow td:nth-child(2),
.theme--dark tr.filterRow td:nth-child(3) {
  background: #4f4e4e; /* Állítsd be a háttérszínt sötét témához */
}
.theme--light tr.filterRow td:nth-child(1),
.theme--light tr.filterRow td:nth-child(2),
.theme--light tr.filterRow td:nth-child(3) {
  background: #c3c1c1;
}
.v-data-table
  > .v-data-table__wrapper
  tbody
  tr.v-data-table__expanded__content {
  box-shadow: none;
}
.v-data-table
  > .v-data-table__wrapper
  tbody
  tr.v-data-table__expanded__content
  td {
  padding-left: 0px !important;
  padding-right: 0px !important;
}
.v-data-table
  > .v-data-table__wrapper
  tbody
  tr.v-data-table__expanded__content
  .v-tabs-items {
  padding-top: 12px !important;
}
.v-tab {
  font-size: 12px;
}
.filterRow input {
  min-width: 50px;
}
tr:hover {
  background-color: #f07c0018 !important;
}
.filterRow {
  background-color: rgba(128, 128, 128, 0.497) !important;
}
.filterRow:hover {
  background-color: rgba(128, 128, 128, 0.497) !important;
}
td.text-start {
  padding: 10px !important;
}
.datetime {
  padding: 10px 0px 10px 0px !important;
  min-width: 170px;
}
.v-list-item__title {
  font-size: inherit;
}
.table-row .v-text-field__details {
  display: none;
}
.table-row .v-input__slot {
  margin-bottom: unset;
}
.v-data-table__mobile-row {
  padding-bottom: 10px !important;
}
::-webkit-scrollbar {
  -webkit-appearance: none;
  width: 0px;
  height: 10px;
}
::-webkit-scrollbar-thumb {
  border-radius: 4px;
  background-color: rgba(0, 0, 0, 0.5);
  -webkit-box-shadow: 0 0 1px rgba(255, 255, 255, 0.5);
}
// .v-data-table__wrapper {
//   max-height: 450px;
// }
@media (max-width: 600px) {
  .filterRow {
    display: grid;
  }
}
@media (max-width: 480px) {
  .v-expansion-panel-content__wrap {
    padding: 0px 14px 16px !important;
  }
}
</style>
