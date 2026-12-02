<template>
  <div>
    <v-row align="center">
      <v-col cols="12" sm="3">
        <v-select
          v-model="filters.partnerId"
          :items="master.partners"
          item-text="name"
          item-value="id"
          :label="$t('quality.partner')"
          clearable
        />
      </v-col>
      <v-col cols="12" sm="3">
        <v-select
          v-if="isClaim"
          v-model="filters.damageTypeId"
          :items="master.damageTypes || []"
          item-text="name"
          item-value="id"
          :label="$t('quality.damageTypeId')"
          clearable
        />
        <v-select
          v-else
          v-model="filters.statusId"
          :items="master.statuses || []"
          item-text="name"
          item-value="id"
          :label="$t('quality.statusId')"
          clearable
        />
      </v-col>
      <v-col cols="12" sm="2">
        <v-text-field
          v-model="filters.from"
          type="date"
          :label="$t('quality.from')"
        />
      </v-col>
      <v-col cols="12" sm="2">
        <v-text-field
          v-model="filters.to"
          type="date"
          :label="$t('quality.to')"
        />
      </v-col>
      <v-col cols="12" sm="2">
        <v-btn color="primary" @click="search">{{
          $t('quality.search')
        }}</v-btn>
      </v-col>
    </v-row>
    <v-btn color="primary" class="mb-4" @click="openCreate">
      {{ $t('quality.newCase') }}
    </v-btn>
    <v-data-table
      :headers="headers"
      :items="items"
      :loading="loading"
      :page.sync="page"
      :items-per-page.sync="limit"
      :server-items-length="total"
      :footer-props="{ 'items-per-page-options': [10, 20, 50] }"
      :no-data-text="$t('quality.noData')"
      @update:options="loadOptions"
    >
      <template #[`item.actions`]="{ item }">
        <v-btn
          icon
          small
          :aria-label="$t('quality.details')"
          @click="openDetails(item)"
        >
          <v-icon>mdi-eye</v-icon>
        </v-btn>
        <v-btn
          icon
          small
          :aria-label="$t('quality.edit')"
          @click="openEdit(item)"
        >
          <v-icon>mdi-pencil</v-icon>
        </v-btn>
        <v-btn
          icon
          small
          :aria-label="$t('quality.delete')"
          @click="deleteCase(item)"
        >
          <v-icon>mdi-delete</v-icon>
        </v-btn>
      </template>
    </v-data-table>

    <v-dialog v-model="formOpen" max-width="800" persistent>
      <v-card>
        <v-card-title>{{
          $t(editing ? 'quality.edit' : 'quality.newCase')
        }}</v-card-title>
        <v-card-text>
          <v-form ref="caseForm" @submit.prevent="saveCase">
            <v-row>
              <v-col v-for="field in fields" :key="field.key" cols="12" sm="6">
                <v-select
                  v-if="field.options"
                  v-model="form[field.key]"
                  :items="master[field.options] || []"
                  :item-text="
                    field.options === 'exceptionCodes' ? 'code' : 'name'
                  "
                  item-value="id"
                  :label="$t(`quality.${field.key}`)"
                  :rules="field.required ? [required] : []"
                  :clearable="!field.required"
                />
                <v-textarea
                  v-else-if="field.key === 'note'"
                  v-model="form[field.key]"
                  :label="$t(`quality.${field.key}`)"
                  rows="2"
                />
                <v-text-field
                  v-else
                  v-model="form[field.key]"
                  :label="$t(`quality.${field.key}`)"
                  :type="field.type || 'text'"
                  :min="field.type === 'number' ? 0 : undefined"
                  :max="field.percent ? 100 : undefined"
                  :step="field.type === 'number' ? '0.01' : undefined"
                  :rules="field.required ? [required] : []"
                />
              </v-col>
            </v-row>
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text :disabled="saving" @click="formOpen = false">{{
            $t('common.cancel')
          }}</v-btn>
          <v-btn color="primary" :loading="saving" @click="saveCase">{{
            $t('common.save')
          }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="detailsOpen" max-width="850">
      <v-card v-if="detail">
        <v-card-title
          >{{ $t('quality.details') }}: {{ detail[numberKey] }}</v-card-title
        >
        <v-card-text>
          <v-row>
            <v-col
              v-for="field in fields"
              :key="field.key"
              cols="12"
              sm="6"
              class="py-1"
            >
              <strong>{{ $t(`quality.${field.key}`) }}:</strong>
              {{ displayValue(field, detail) }}
            </v-col>
          </v-row>
          <div class="d-flex align-center mt-6 mb-2">
            <h3>
              {{ $t(isClaim ? 'quality.recoveries' : 'quality.finance') }}
            </h3>
            <v-spacer />
            <v-btn small color="primary" @click="openChild()">{{
              $t('quality.add')
            }}</v-btn>
          </div>
          <v-simple-table>
            <template #default>
              <thead>
                <tr>
                  <th v-for="field in childFields" :key="field.key">
                    {{ $t(`quality.${field.key}`) }}
                  </th>
                  <th>{{ $t('quality.actions') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="child in detail[childListKey]"
                  :key="child[childIdKey]"
                >
                  <td v-for="field in childFields" :key="field.key">
                    {{ child[field.key] || '—' }}
                  </td>
                  <td class="text-no-wrap">
                    <v-btn
                      icon
                      small
                      :aria-label="$t('quality.edit')"
                      @click="openChild(child)"
                      ><v-icon>mdi-pencil</v-icon></v-btn
                    >
                    <v-btn
                      icon
                      small
                      :aria-label="$t('quality.delete')"
                      @click="deleteChild(child)"
                      ><v-icon>mdi-delete</v-icon></v-btn
                    >
                  </td>
                </tr>
                <tr v-if="!detail[childListKey].length">
                  <td :colspan="childFields.length + 1">
                    {{ $t('quality.noData') }}
                  </td>
                </tr>
              </tbody>
            </template>
          </v-simple-table>
        </v-card-text>
        <v-card-actions
          ><v-spacer /><v-btn text @click="detailsOpen = false">{{
            $t('quality.close')
          }}</v-btn></v-card-actions
        >
      </v-card>
    </v-dialog>
    <v-dialog v-model="childOpen" max-width="500" persistent>
      <v-card>
        <v-card-title>{{
          $t(isClaim ? 'quality.recovery' : 'quality.financeItem')
        }}</v-card-title>
        <v-card-text>
          <v-form ref="childForm" @submit.prevent="saveChild">
            <v-text-field
              v-for="field in childFields"
              :key="field.key"
              v-model="childForm[field.key]"
              :label="$t(`quality.${field.key}`)"
              :type="field.type || 'text'"
              :min="field.type === 'number' ? 0 : undefined"
              :step="field.type === 'number' ? '0.01' : undefined"
              :rules="field.required ? [required] : []"
            />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text :disabled="saving" @click="childOpen = false">{{
            $t('common.cancel')
          }}</v-btn>
          <v-btn color="primary" :loading="saving" @click="saveChild">{{
            $t('common.save')
          }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
import { APIGET, APIPOSTJSON, APIPUT, APIDELETE } from '@/api/apiHelper';

const claimFields = [
  { key: 'claimNumber', required: true },
  { key: 'partnerId', options: 'partners', required: true },
  { key: 'awbNumber' },
  { key: 'customerCode' },
  { key: 'claimDate', type: 'date', required: true },
  { key: 'shipmentDate', type: 'date' },
  { key: 'damageTypeId', options: 'damageTypes', required: true },
  { key: 'responsibilityId', options: 'responsibilityParties' },
  { key: 'responsibilityPercent', type: 'number', percent: true },
  { key: 'amountHuf', type: 'number', required: true },
  { key: 'note' }
];
const complaintFields = [
  { key: 'complaintNumber', required: true },
  { key: 'partnerId', options: 'partners', required: true },
  { key: 'customerCode' },
  { key: 'awbNumber' },
  { key: 'receivedDate', type: 'date', required: true },
  { key: 'closedDate', type: 'date' },
  { key: 'exceptionCodeId', options: 'exceptionCodes', required: true },
  { key: 'statusId', options: 'statuses', required: true },
  { key: 'compensationPercent', type: 'number', percent: true },
  { key: 'financeHandoverDate', type: 'date' },
  { key: 'financialCloseDate', type: 'date' }
];

export default {
  props: { type: { type: String, required: true } },
  data() {
    return {
      master: { partners: [] },
      items: [],
      total: 0,
      page: 1,
      limit: 20,
      filters: {
        partnerId: null,
        damageTypeId: null,
        statusId: null,
        from: '',
        to: ''
      },
      appliedFilters: {},
      loading: false,
      saving: false,
      formOpen: false,
      detailsOpen: false,
      childOpen: false,
      editing: false,
      childEditing: false,
      form: {},
      initialForm: {},
      childForm: {},
      detail: null,
      requestVersion: 0
    };
  },
  computed: {
    isClaim() {
      return this.type === 'claim';
    },
    fields() {
      return this.isClaim ? claimFields : complaintFields;
    },
    idKey() {
      return this.isClaim ? 'claimId' : 'complaintId';
    },
    numberKey() {
      return this.isClaim ? 'claimNumber' : 'complaintNumber';
    },
    childIdKey() {
      return this.isClaim ? 'recoveryId' : 'financeId';
    },
    childListKey() {
      return this.isClaim ? 'recoveries' : 'finance';
    },
    childFields() {
      return this.isClaim
        ? [
            { key: 'amountHuf', type: 'number', required: true },
            { key: 'invoiceNumber' },
            { key: 'recoveryDate', type: 'date' }
          ]
        : [
            { key: 'amountHuf', type: 'number', required: true },
            { key: 'creditNoteNumber' },
            { key: 'invoiceNumber' },
            { key: 'accountingDate', type: 'date' }
          ];
    },
    headers() {
      return [
        {
          text: this.$t(`quality.${this.numberKey}`),
          value: this.numberKey,
          sortable: false
        },
        {
          text: this.$t('quality.partner'),
          value: 'partnerName',
          sortable: false
        },
        {
          text: this.$t(
            this.isClaim ? 'quality.claimDate' : 'quality.receivedDate'
          ),
          value: this.isClaim ? 'claimDate' : 'receivedDate',
          sortable: false
        },
        {
          text: this.$t(
            this.isClaim ? 'quality.amountHuf' : 'quality.statusId'
          ),
          value: this.isClaim ? 'amountHuf' : 'statusName',
          sortable: false
        },
        { text: this.$t('quality.actions'), value: 'actions', sortable: false }
      ];
    }
  },
  mounted() {
    this.loadMaster();
  },
  methods: {
    required(value) {
      return (
        (value !== null &&
          value !== undefined &&
          String(value).trim() !== '') ||
        this.$t('quality.required')
      );
    },
    notify(error) {
      this.$store.dispatch('notification/addNotification', {
        type: 'error',
        message:
          error.response?.data?.message ||
          error.message ||
          this.$t('common.genericError')
      });
    },
    async request(method, endpoint, data) {
      const response = await method(endpoint, data, this.$store.state.token);
      if (response.data.status < 200 || response.data.status >= 300) {
        throw new Error(
          response.data.message || this.$t('common.genericError')
        );
      }
      return response.data.payload;
    },
    async loadMaster() {
      try {
        this.master = await this.request(
          APIGET,
          this.isClaim ? 'getClaimMasterData' : 'getComplaintMasterData',
          null
        );
      } catch (error) {
        this.notify(error);
      }
    },
    async loadOptions(options) {
      this.page = options.page;
      this.limit = options.itemsPerPage;
      await this.loadList();
    },
    async loadList() {
      const version = ++this.requestVersion;
      this.loading = true;
      try {
        const result = await this.request(
          APIGET,
          this.isClaim ? 'getClaims' : 'getComplaints',
          { ...this.appliedFilters, page: this.page, limit: this.limit }
        );
        if (version === this.requestVersion) {
          this.items = result.items;
          this.total = result.total;
        }
      } catch (error) {
        if (version === this.requestVersion) this.notify(error);
      } finally {
        if (version === this.requestVersion) this.loading = false;
      }
    },
    search() {
      this.appliedFilters = Object.fromEntries(
        Object.entries(this.filters).filter(
          ([, value]) => value !== null && value !== ''
        )
      );
      if (this.page !== 1) this.page = 1;
      else this.loadList();
    },
    blankForm(fields, values = {}) {
      return Object.fromEntries(
        fields.map(({ key }) => [key, values[key] ?? null])
      );
    },
    openCreate() {
      this.editing = false;
      this.form = this.blankForm(this.fields);
      this.formOpen = true;
      this.$nextTick(() => this.$refs.caseForm?.resetValidation());
    },
    openEdit(item) {
      this.editing = true;
      this.form = {
        ...this.blankForm(this.fields, item),
        [this.idKey]: item[this.idKey]
      };
      this.initialForm = { ...this.form };
      this.formOpen = true;
      this.$nextTick(() => this.$refs.caseForm?.resetValidation());
    },
    cleanValues(form, fields) {
      const result = { ...form };
      fields.forEach(({ key, required }) => {
        if (!required && result[key] === '') result[key] = null;
      });
      return result;
    },
    async saveCase() {
      if (this.saving || !this.$refs.caseForm.validate()) return;
      this.saving = true;
      try {
        const endpoint = this.isClaim
          ? this.editing
            ? 'updateClaim'
            : 'createClaim'
          : this.editing
            ? 'updateComplaint'
            : 'createComplaint';
        let payload = this.cleanValues(this.form, this.fields);
        if (this.editing) {
          const changed = Object.entries(payload).filter(
            ([key, value]) =>
              key !== this.idKey &&
              String(value ?? '') !== String(this.initialForm[key] ?? '')
          );
          if (!changed.length) {
            this.formOpen = false;
            return;
          }
          payload = {
            [this.idKey]: this.form[this.idKey],
            ...Object.fromEntries(changed)
          };
        }
        await this.request(
          this.editing ? APIPUT : APIPOSTJSON,
          endpoint,
          payload
        );
        this.formOpen = false;
        await this.loadList();
      } catch (error) {
        this.notify(error);
      } finally {
        this.saving = false;
      }
    },
    confirmDelete(action) {
      this.$store.dispatch('notification/showModal', {
        message: this.$t('quality.confirmDelete'),
        buttons: [
          {
            text: this.$t('common.cancel'),
            style: 'secondary',
            action: () => this.$store.dispatch('notification/hideModal')
          },
          {
            text: this.$t('common.yes'),
            style: 'primary',
            action: () => {
              this.$store.dispatch('notification/hideModal');
              action();
            }
          }
        ]
      });
    },
    deleteCase(item) {
      this.confirmDelete(async () => {
        try {
          await this.request(
            APIDELETE,
            this.isClaim ? 'deleteClaim' : 'deleteComplaint',
            { [this.idKey]: item[this.idKey] }
          );
          await this.loadList();
        } catch (error) {
          this.notify(error);
        }
      });
    },
    async openDetails(item) {
      try {
        this.detail = await this.request(
          APIGET,
          this.isClaim ? 'getClaim' : 'getComplaint',
          { id: item[this.idKey] }
        );
        this.detailsOpen = true;
      } catch (error) {
        this.notify(error);
      }
    },
    displayValue(field, item) {
      if (field.options) {
        const option = (this.master[field.options] || []).find(
          (entry) => String(entry.id) === String(item[field.key])
        );
        return option ? option.name || option.code : (item[field.key] ?? '—');
      }
      return item[field.key] ?? '—';
    },
    openChild(child = null) {
      this.childEditing = !!child;
      this.childForm = this.blankForm(this.childFields, child || {});
      if (child) this.childForm[this.childIdKey] = child[this.childIdKey];
      this.childOpen = true;
      this.$nextTick(() => this.$refs.childForm?.resetValidation());
    },
    async saveChild() {
      if (this.saving || !this.$refs.childForm.validate()) return;
      this.saving = true;
      try {
        const endpoint = this.isClaim
          ? this.childEditing
            ? 'updateRecovery'
            : 'createRecovery'
          : this.childEditing
            ? 'updateFinance'
            : 'createFinance';
        await this.request(this.childEditing ? APIPUT : APIPOSTJSON, endpoint, {
          ...this.cleanValues(this.childForm, this.childFields),
          [this.idKey]: this.detail[this.idKey]
        });
        this.childOpen = false;
        await this.openDetails(this.detail);
      } catch (error) {
        this.notify(error);
      } finally {
        this.saving = false;
      }
    },
    deleteChild(child) {
      this.confirmDelete(async () => {
        try {
          await this.request(
            APIDELETE,
            this.isClaim ? 'deleteRecovery' : 'deleteFinance',
            {
              [this.idKey]: this.detail[this.idKey],
              [this.childIdKey]: child[this.childIdKey]
            }
          );
          await this.openDetails(this.detail);
        } catch (error) {
          this.notify(error);
        }
      });
    }
  }
};
</script>
