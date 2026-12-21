<template>
  <div>
    <v-row align="center">
      <v-col cols="12" sm="3" md="2">
        <v-select
          v-model="filters.handlerId"
          :items="master.handlers || []"
          item-text="name"
          item-value="id"
          :label="$t('intl.fields.handlerId')"
          clearable
        />
      </v-col>
      <v-col cols="12" sm="3" md="2">
        <v-select
          v-model="filters.serviceType"
          :items="master.serviceTypes || []"
          :label="$t('intl.fields.serviceType')"
          clearable
        />
      </v-col>
      <v-col cols="12" sm="3" md="2">
        <v-select
          v-model="filters.financeStatusId"
          :items="master.financeStatuses || []"
          item-text="name"
          item-value="id"
          :label="$t('intl.fields.financeStatusId')"
          clearable
        />
      </v-col>
      <v-col cols="12" sm="3" md="2">
        <v-select
          v-model="filters.resultId"
          :items="master.investigationResults || []"
          item-text="shortHu"
          item-value="id"
          :label="$t('intl.fields.resultId')"
          clearable
        />
      </v-col>
      <v-col cols="12" sm="3" md="2">
        <v-select
          v-model="filters.reasonId"
          :items="master.investigationReasons || []"
          item-text="shortHu"
          item-value="id"
          :label="$t('intl.fields.reasonId')"
          clearable
        />
      </v-col>
      <v-col cols="12" sm="3" md="2">
        <v-text-field
          v-model="filters.sapCode"
          :label="$t('intl.fields.sapCode')"
          clearable
        />
      </v-col>
      <v-col cols="12" sm="3" md="2">
        <v-text-field
          v-model="filters.awbNumber"
          :label="$t('intl.fields.awbNumber')"
          clearable
        />
      </v-col>
      <v-col cols="12" sm="3" md="2">
        <v-text-field
          v-model="filters.protocolYear"
          type="number"
          :label="$t('intl.fields.protocolYear')"
          clearable
        />
      </v-col>
      <v-col cols="12" sm="3" md="2">
        <v-text-field
          v-model="filters.from"
          type="date"
          :label="$t('quality.from')"
        />
      </v-col>
      <v-col cols="12" sm="3" md="2">
        <v-text-field
          v-model="filters.to"
          type="date"
          :label="$t('quality.to')"
        />
      </v-col>
      <v-col cols="12" sm="3" md="2">
        <v-btn color="primary" @click="search">{{
          $t('quality.search')
        }}</v-btn>
      </v-col>
    </v-row>
    <v-btn color="primary" class="mb-4 mr-2" @click="openCreate">
      {{ $t('quality.newCase') }}
    </v-btn>
    <v-btn class="mb-4" outlined @click="openRates">{{
      $t('intl.exchangeRates')
    }}</v-btn>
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
      <template #[`item.protocol`]="{ item }">{{
        protocolNumber(item)
      }}</template>
      <template #[`item.status`]="{ item }">
        <v-select
          :key="`${item.intlClaimId}-${statusSelectVersion}`"
          :value="item.status"
          :items="statusOptions"
          :aria-label="$t('intl.fields.status')"
          :disabled="statusSaving || statusConfirmOpen"
          dense
          hide-details
          @change="changeStatus(item, $event)"
        />
      </template>
      <template #[`item.amountHuf`]="{ item }">{{
        formatAmount(item.amountHuf, 0)
      }}</template>
      <template #[`item.coveredPercent`]="{ item }">
        <v-chip
          small
          :color="Number(item.coveredPercent) === 100 ? 'success' : 'warning'"
          >{{ Number(item.coveredPercent) }}%</v-chip
        >
        <v-icon v-if="Number(item.hasSpecialRule)" small color="warning">
          mdi-alert-circle-outline
        </v-icon>
      </template>
      <template #[`item.actions`]="{ item }">
        <v-btn
          icon
          small
          :aria-label="$t('quality.details')"
          @click="openDetails(item.intlClaimId)"
          ><v-icon>mdi-eye</v-icon></v-btn
        >
        <v-btn
          icon
          small
          :aria-label="$t('quality.edit')"
          @click="openEdit(item)"
          ><v-icon>mdi-pencil</v-icon></v-btn
        >
        <v-btn
          icon
          small
          :aria-label="$t('quality.delete')"
          @click="deleteCase(item)"
          ><v-icon>mdi-delete</v-icon></v-btn
        >
      </template>
    </v-data-table>

    <v-dialog v-model="statusConfirmOpen" max-width="500" persistent>
      <v-card>
        <v-card-title>{{ $t('intl.fields.status') }}</v-card-title>
        <v-card-text>{{ $t('intl.confirmFinanceHandover') }}</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text @click="cancelStatusChange">{{
            $t('common.cancel')
          }}</v-btn>
          <v-btn color="primary" @click="confirmStatusChange">{{
            $t('common.yes')
          }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="formOpen" max-width="1000" persistent scrollable>
      <v-card>
        <v-card-title>{{
          $t(editing ? 'quality.edit' : 'quality.newCase')
        }}</v-card-title>
        <v-card-text>
          <v-form ref="caseForm" @submit.prevent="saveCase">
            <v-row>
              <v-col
                v-for="field in formFields"
                :key="field.key"
                cols="12"
                sm="6"
              >
                <v-select
                  v-if="field.options"
                  v-model="form[field.key]"
                  :items="master[field.options] || []"
                  :item-text="field.text"
                  :item-value="field.value || (field.text ? 'id' : undefined)"
                  :label="$t(`intl.fields.${field.key}`)"
                  :rules="field.required ? [required] : []"
                  :clearable="!field.required"
                />
                <v-textarea
                  v-else-if="field.textarea"
                  v-model="form[field.key]"
                  :label="$t(`intl.fields.${field.key}`)"
                  rows="2"
                />
                <v-text-field
                  v-else
                  v-model="form[field.key]"
                  :label="$t(`intl.fields.${field.key}`)"
                  :type="field.type || 'text'"
                  :min="field.type === 'number' ? 0 : undefined"
                  :step="field.type === 'number' ? 'any' : undefined"
                  :disabled="field.disabled"
                  :rules="field.required ? [required] : []"
                />
              </v-col>
            </v-row>
            <template v-if="!editing">
              <div class="d-flex align-center mt-4">
                <h3>{{ $t('intl.liabilities') }}</h3>
                <v-spacer />
                <v-btn small color="primary" @click="addCreateLiability">
                  {{ $t('quality.add') }}
                </v-btn>
              </div>
              <v-row
                v-for="liability in createLiabilities"
                :key="liability.key"
                align="center"
              >
                <v-col cols="12" sm="6">
                  <v-select
                    v-model="liability.partnerId"
                    :items="master.partners || []"
                    item-text="displayName"
                    item-value="id"
                    :label="$t('quality.partner')"
                    :rules="[required]"
                  />
                </v-col>
                <v-col cols="10" sm="5">
                  <v-text-field
                    v-model="liability.percent"
                    type="number"
                    min="0"
                    max="100"
                    step="any"
                    :label="$t('intl.fields.percent')"
                    :rules="[required]"
                  />
                </v-col>
                <v-col cols="2" sm="1">
                  <v-btn
                    icon
                    :aria-label="$t('quality.delete')"
                    @click="removeCreateLiability(liability.key)"
                  >
                    <v-icon>mdi-delete</v-icon>
                  </v-btn>
                </v-col>
              </v-row>
            </template>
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

    <v-dialog v-model="detailsOpen" max-width="1000" scrollable>
      <v-card v-if="detail">
        <v-card-title
          >{{ $t('quality.details') }}:
          {{ protocolNumber(detail) }}</v-card-title
        >
        <v-card-text>
          <v-alert
            v-for="rule in detail.specialRules"
            :key="rule.ruleId"
            type="warning"
            dense
            text
          >
            <strong v-if="rule.kCode">{{ rule.kCode }}: </strong
            >{{ rule.ruleText }}
          </v-alert>
          <v-row>
            <v-col
              v-for="field in fields"
              :key="field.key"
              cols="12"
              sm="6"
              class="py-1"
            >
              <strong>{{ $t(`intl.fields.${field.key}`) }}:</strong>
              {{ displayValue(field, detail) }}
            </v-col>
            <v-col cols="12" sm="6" class="py-1">
              <strong>{{ $t('intl.fields.exchangeRate') }}:</strong>
              {{ detail.exchangeRate }}
            </v-col>
          </v-row>

          <div class="d-flex align-center mt-6 mb-2">
            <h3>{{ $t('intl.documents') }}</h3>
            <v-spacer />
            <v-btn small color="primary" @click="openDocument()">{{
              $t('quality.add')
            }}</v-btn>
          </div>
          <v-simple-table dense>
            <template #default>
              <thead>
                <tr>
                  <th>{{ $t('intl.fields.fullNumber') }}</th>
                  <th>{{ $t('intl.fields.documentTypeId') }}</th>
                  <th>{{ $t('intl.fields.printed') }}</th>
                  <th>{{ $t('intl.fields.printOrder') }}</th>
                  <th>{{ $t('quality.actions') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="doc in detail.documents" :key="doc.documentId">
                  <td>{{ doc.fullNumber || '—' }}</td>
                  <td>{{ doc.documentType }}</td>
                  <td>
                    <v-icon small>{{
                      doc.printed ? 'mdi-check' : 'mdi-minus'
                    }}</v-icon>
                  </td>
                  <td>{{ doc.printOrder || '—' }}</td>
                  <td class="text-no-wrap">
                    <v-btn
                      icon
                      small
                      :aria-label="$t('quality.edit')"
                      @click="openDocument(doc)"
                      ><v-icon>mdi-pencil</v-icon></v-btn
                    >
                    <v-btn
                      icon
                      small
                      :aria-label="$t('quality.delete')"
                      @click="deleteDocument(doc)"
                      ><v-icon>mdi-delete</v-icon></v-btn
                    >
                  </td>
                </tr>
                <tr v-if="!detail.documents.length">
                  <td colspan="5">{{ $t('quality.noData') }}</td>
                </tr>
              </tbody>
            </template>
          </v-simple-table>

          <div class="d-flex align-center mt-6 mb-2">
            <h3>
              {{ $t('intl.liabilities') }}
              <v-chip
                small
                class="ml-2"
                :color="
                  Number(detail.coveredPercent) === 100 ? 'success' : 'warning'
                "
                >{{ Number(detail.coveredPercent) }}%</v-chip
              >
            </h3>
            <v-spacer />
            <v-btn small color="primary" @click="openLiability()">{{
              $t('quality.add')
            }}</v-btn>
          </div>
          <v-simple-table dense>
            <template #default>
              <thead>
                <tr>
                  <th>{{ $t('quality.partner') }}</th>
                  <th>{{ $t('intl.fields.percent') }}</th>
                  <th>{{ $t('quality.amountHuf') }}</th>
                  <th>{{ $t('intl.fields.amountEur') }}</th>
                  <th>{{ $t('quality.actions') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="l in detail.liabilities" :key="l.liabilityId">
                  <td>{{ l.partnerName }}</td>
                  <td>{{ Number(l.percent) }}%</td>
                  <td>{{ formatAmount(l.amountHuf, 0) }}</td>
                  <td>{{ formatAmount(l.amountEur, 2) }}</td>
                  <td class="text-no-wrap">
                    <v-btn
                      icon
                      small
                      :aria-label="$t('quality.edit')"
                      @click="openLiability(l)"
                      ><v-icon>mdi-pencil</v-icon></v-btn
                    >
                    <v-btn
                      icon
                      small
                      :aria-label="$t('quality.delete')"
                      @click="deleteLiability(l)"
                      ><v-icon>mdi-delete</v-icon></v-btn
                    >
                  </td>
                </tr>
                <tr v-if="!detail.liabilities.length">
                  <td colspan="5">{{ $t('quality.noData') }}</td>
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

    <v-dialog v-model="documentOpen" max-width="500" persistent>
      <v-card>
        <v-card-title>{{ $t('intl.document') }}</v-card-title>
        <v-card-text>
          <v-form ref="documentForm" @submit.prevent="saveDocument">
            <v-select
              v-model="documentForm.documentTypeId"
              :items="master.documentTypes || []"
              item-text="code"
              item-value="id"
              :label="$t('intl.fields.documentTypeId')"
              :rules="[required]"
            />
            <v-select
              v-model="documentForm.correctionSuffix"
              :items="master.correctionSuffixes || []"
              :label="$t('intl.fields.correctionSuffix')"
              clearable
            />
            <v-text-field
              v-model="documentForm.printOrder"
              type="number"
              min="1"
              :label="$t('intl.fields.printOrder')"
            />
            <v-switch
              v-model="documentForm.printed"
              :label="$t('intl.fields.printed')"
            />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text :disabled="saving" @click="documentOpen = false">{{
            $t('common.cancel')
          }}</v-btn>
          <v-btn color="primary" :loading="saving" @click="saveDocument">{{
            $t('common.save')
          }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="liabilityOpen" max-width="500" persistent>
      <v-card>
        <v-card-title>{{ $t('intl.liability') }}</v-card-title>
        <v-card-text>
          <v-form ref="liabilityForm" @submit.prevent="saveLiability">
            <v-select
              v-model="liabilityForm.partnerId"
              :items="master.partners || []"
              item-text="displayName"
              item-value="id"
              :label="$t('quality.partner')"
              :rules="[required]"
            />
            <v-text-field
              v-model="liabilityForm.percent"
              type="number"
              min="0"
              max="100"
              step="any"
              :label="$t('intl.fields.percent')"
              :rules="[required]"
            />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text :disabled="saving" @click="liabilityOpen = false">{{
            $t('common.cancel')
          }}</v-btn>
          <v-btn color="primary" :loading="saving" @click="saveLiability">{{
            $t('common.save')
          }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="ratesOpen" max-width="500" scrollable>
      <v-card>
        <v-card-title>{{ $t('intl.exchangeRates') }}</v-card-title>
        <v-card-text>
          <v-form ref="rateForm" @submit.prevent="saveRate">
            <v-row align="center">
              <v-col cols="12" sm="5">
                <v-text-field
                  v-model="rateForm.rateDate"
                  type="date"
                  :label="$t('intl.fields.rateDate')"
                  :rules="[required]"
                />
              </v-col>
              <v-col cols="12" sm="4">
                <v-text-field
                  v-model="rateForm.eurHuf"
                  type="number"
                  min="0"
                  step="any"
                  :label="$t('intl.eurHuf')"
                  :rules="[required]"
                />
              </v-col>
              <v-col cols="12" sm="3">
                <v-btn color="primary" :loading="saving" @click="saveRate">{{
                  $t('common.save')
                }}</v-btn>
              </v-col>
            </v-row>
          </v-form>
          <v-simple-table dense>
            <template #default>
              <thead>
                <tr>
                  <th>{{ $t('intl.fields.rateDate') }}</th>
                  <th>{{ $t('intl.eurHuf') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="rate in rates" :key="rate.rateDate">
                  <td>{{ rate.rateDate }}</td>
                  <td>{{ rate.eurHuf }}</td>
                </tr>
                <tr v-if="!rates.length">
                  <td colspan="2">{{ $t('quality.noData') }}</td>
                </tr>
              </tbody>
            </template>
          </v-simple-table>
        </v-card-text>
        <v-card-actions
          ><v-spacer /><v-btn text @click="ratesOpen = false">{{
            $t('quality.close')
          }}</v-btn></v-card-actions
        >
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
import { APIGET, APIPOSTJSON, APIPUT, APIDELETE } from '@/api/apiHelper';

const fields = [
  {
    key: 'protocolTypeId',
    options: 'documentTypes',
    text: 'code',
    required: true
  },
  { key: 'protocolSeq', type: 'number', disabled: true },
  { key: 'protocolSubSeq', type: 'number' },
  { key: 'protocolYear', type: 'number', required: true },
  { key: 'handlerId', options: 'handlers', text: 'name', required: true },
  { key: 'serviceType', options: 'serviceTypes', required: true },
  {
    key: 'senderName',
    options: 'partners',
    text: 'name',
    value: 'displayName',
    required: true
  },
  { key: 'costBearerName', required: true },
  { key: 'consigneeName', required: true },
  { key: 'claimantType', options: 'claimantTypes', required: true },
  { key: 'awbNumber', required: true },
  { key: 'folderPath' },
  { key: 'sapCode' },
  { key: 'weightData', type: 'number' },
  { key: 'protocolDate', type: 'date', required: true },
  { key: 'eventDate', type: 'date', required: true },
  {
    key: 'eventDateTypeId',
    options: 'eventDateTypes',
    text: 'name',
    required: true
  },
  { key: 'invoiceFulfillmentDate', type: 'date' },
  {
    key: 'resultId',
    options: 'investigationResults',
    text: 'shortHu',
    required: true
  },
  {
    key: 'reasonId',
    options: 'investigationReasons',
    text: 'shortHu',
    required: true
  },
  { key: 'investigationText', textarea: true },
  { key: 'amountHuf', type: 'number' },
  { key: 'amountEur', type: 'number' },
  { key: 'rateDate', type: 'date' },
  { key: 'note', textarea: true },
  { key: 'financeHandoverDate', type: 'date' },
  { key: 'financeNote', textarea: true },
  { key: 'eposInvoiced' },
  { key: 'financeStatusId', options: 'financeStatuses', text: 'name' }
];

const today = () => new Date().toISOString().slice(0, 10);

export default {
  data() {
    return {
      fields,
      formFields: fields.filter(({ key }) => key !== 'sapCode'),
      master: {},
      items: [],
      total: 0,
      page: 1,
      limit: 20,
      filters: {
        handlerId: null,
        serviceType: null,
        financeStatusId: null,
        resultId: null,
        reasonId: null,
        sapCode: '',
        awbNumber: '',
        protocolYear: '',
        from: '',
        to: ''
      },
      appliedFilters: {},
      loading: false,
      saving: false,
      statusSaving: false,
      statusConfirmOpen: false,
      pendingStatusItem: null,
      statusSelectVersion: 0,
      formOpen: false,
      detailsOpen: false,
      documentOpen: false,
      liabilityOpen: false,
      ratesOpen: false,
      editing: false,
      form: {},
      initialForm: {},
      createLiabilities: [],
      nextCreateLiabilityKey: 0,
      documentForm: {},
      liabilityForm: {},
      rateForm: { rateDate: today(), eurHuf: '' },
      rates: [],
      detail: null,
      requestVersion: 0
    };
  },
  computed: {
    statusOptions() {
      return ['open', 'in_progress', 'done', 'finance_handover', 'closed'].map(
        (value) => ({ value, text: this.$t(`intl.statuses.${value}`) })
      );
    },
    headers() {
      return [
        { text: this.$t('intl.protocol'), value: 'protocol', sortable: false },
        {
          text: this.$t('intl.fields.status'),
          value: 'status',
          sortable: false
        },
        {
          text: this.$t('intl.fields.handlerId'),
          value: 'handlerName',
          sortable: false
        },
        {
          text: this.$t('intl.fields.serviceType'),
          value: 'serviceType',
          sortable: false
        },
        {
          text: this.$t('intl.fields.awbNumber'),
          value: 'awbNumber',
          sortable: false
        },
        {
          text: this.$t('intl.fields.sapCode'),
          value: 'sapCode',
          sortable: false
        },
        {
          text: this.$t('intl.fields.protocolDate'),
          value: 'protocolDate',
          sortable: false
        },
        {
          text: this.$t('quality.amountHuf'),
          value: 'amountHuf',
          sortable: false
        },
        {
          text: this.$t('intl.liabilities'),
          value: 'coveredPercent',
          sortable: false
        },
        {
          text: this.$t('intl.fields.financeStatusId'),
          value: 'financeStatusName',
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
    formatAmount(amount, digits) {
      return new Intl.NumberFormat(this.$i18n.locale, {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits
      }).format(Number(amount));
    },
    protocolNumber(item) {
      if (item.protocolSeq === null || item.protocolSeq === undefined) {
        return '—';
      }
      return `${item.protocolTypeCode ?? ''}${item.protocolSeq ?? ''}/${
        item.protocolYear ?? ''
      }`;
    },
    async loadMaster() {
      try {
        this.master = await this.request(
          APIGET,
          'getIntlClaimMasterData',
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
        const result = await this.request(APIGET, 'getIntlClaims', {
          ...this.appliedFilters,
          page: this.page,
          limit: this.limit
        });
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
    blankForm(source = {}) {
      return Object.fromEntries(
        this.formFields.map(({ key }) => [key, source[key] ?? null])
      );
    },
    openCreate() {
      this.editing = false;
      this.createLiabilities = [];
      this.nextCreateLiabilityKey = 0;
      this.form = this.blankForm();
      this.formOpen = true;
      this.$nextTick(() => this.$refs.caseForm?.resetValidation());
    },
    changeStatus(item, status) {
      this.statusSelectVersion++;
      if (status === item.status || this.statusSaving) return;
      if (status === 'finance_handover') {
        this.pendingStatusItem = item;
        this.statusConfirmOpen = true;
      } else {
        this.saveStatus(item, status);
      }
    },
    cancelStatusChange() {
      this.statusConfirmOpen = false;
      this.pendingStatusItem = null;
    },
    confirmStatusChange() {
      const item = this.pendingStatusItem;
      this.cancelStatusChange();
      this.saveStatus(item, 'finance_handover');
    },
    async saveStatus(item, status) {
      this.statusSaving = true;
      try {
        await this.request(APIPUT, 'updateIntlClaim', {
          intlClaimId: item.intlClaimId,
          status
        });
        await this.loadList();
      } catch (error) {
        this.notify(error);
      } finally {
        this.statusSaving = false;
      }
    },
    openEdit(item) {
      this.editing = true;
      this.form = {
        ...this.blankForm(item),
        intlClaimId: item.intlClaimId
      };
      this.initialForm = { ...this.form };
      this.formOpen = true;
      this.$nextTick(() => this.$refs.caseForm?.resetValidation());
    },
    cleanValues(form) {
      const result = { ...form };
      this.fields.forEach(({ key }) => {
        if (result[key] === '') result[key] = null;
      });
      return result;
    },
    addCreateLiability() {
      this.createLiabilities.push({
        key: this.nextCreateLiabilityKey++,
        partnerId: null,
        percent: null
      });
    },
    removeCreateLiability(key) {
      this.createLiabilities = this.createLiabilities.filter(
        (liability) => liability.key !== key
      );
    },
    async saveCase() {
      if (this.saving || !this.$refs.caseForm.validate()) return;
      let payload = this.cleanValues(this.form);
      if (this.editing) {
        const changed = Object.entries(payload).filter(
          ([key, value]) =>
            key !== 'intlClaimId' &&
            String(value ?? '') !== String(this.initialForm[key] ?? '')
        );
        if (!changed.length) {
          this.formOpen = false;
          return;
        }
        payload = {
          intlClaimId: this.form.intlClaimId,
          ...Object.fromEntries(changed)
        };
      } else if (payload.amountHuf === null && payload.amountEur === null) {
        this.notify(new Error(this.$t('intl.amountRequired')));
        return;
      }
      if (!this.editing) {
        payload.liabilities = this.createLiabilities.map(
          ({ partnerId, percent }) => ({ partnerId, percent })
        );
      }
      this.saving = true;
      try {
        await this.request(
          this.editing ? APIPUT : APIPOSTJSON,
          this.editing ? 'updateIntlClaim' : 'createIntlClaim',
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
          await this.request(APIDELETE, 'deleteIntlClaim', {
            intlClaimId: item.intlClaimId
          });
          await this.loadList();
        } catch (error) {
          this.notify(error);
        }
      });
    },
    async openDetails(intlClaimId) {
      try {
        this.detail = await this.request(APIGET, 'getIntlClaim', {
          id: intlClaimId
        });
        this.detailsOpen = true;
      } catch (error) {
        this.notify(error);
      }
    },
    async refreshAfterChild() {
      await this.openDetails(this.detail.intlClaimId);
      await this.loadList();
    },
    displayValue(field, item) {
      const value = item[field.key];
      if (field.text) {
        const option = (this.master[field.options] || []).find(
          (entry) => String(entry[field.value || 'id']) === String(value)
        );
        return option ? option[field.text] : (value ?? '—');
      }
      return value === null || value === undefined || value === ''
        ? '—'
        : value;
    },
    openDocument(doc = null) {
      this.documentForm = {
        documentId: doc?.documentId ?? null,
        documentTypeId:
          doc?.documentTypeId ?? this.detail.protocolTypeId ?? null,
        correctionSuffix: doc?.correctionSuffix || null,
        printOrder: doc?.printOrder ?? null,
        printed: !!doc?.printed
      };
      this.documentOpen = true;
      this.$nextTick(() => this.$refs.documentForm?.resetValidation());
    },
    async saveDocument() {
      if (this.saving || !this.$refs.documentForm.validate()) return;
      this.saving = true;
      try {
        const { documentId, ...body } = this.documentForm;
        if (body.printOrder === '') body.printOrder = null;
        await this.request(
          documentId ? APIPUT : APIPOSTJSON,
          documentId ? 'updateIntlDocument' : 'createIntlDocument',
          {
            ...body,
            ...(documentId ? { documentId } : {}),
            intlClaimId: this.detail.intlClaimId
          }
        );
        this.documentOpen = false;
        await this.refreshAfterChild();
      } catch (error) {
        this.notify(error);
      } finally {
        this.saving = false;
      }
    },
    deleteDocument(doc) {
      this.confirmDelete(async () => {
        try {
          await this.request(APIDELETE, 'deleteIntlDocument', {
            intlClaimId: this.detail.intlClaimId,
            documentId: doc.documentId
          });
          await this.refreshAfterChild();
        } catch (error) {
          this.notify(error);
        }
      });
    },
    openLiability(liability = null) {
      this.liabilityForm = {
        liabilityId: liability?.liabilityId ?? null,
        partnerId: liability?.partnerId ?? null,
        percent: liability?.percent ?? null
      };
      this.liabilityOpen = true;
      this.$nextTick(() => this.$refs.liabilityForm?.resetValidation());
    },
    async saveLiability() {
      if (this.saving || !this.$refs.liabilityForm.validate()) return;
      this.saving = true;
      try {
        const { liabilityId, ...body } = this.liabilityForm;
        await this.request(
          liabilityId ? APIPUT : APIPOSTJSON,
          liabilityId ? 'updateIntlLiability' : 'createIntlLiability',
          {
            ...body,
            ...(liabilityId ? { liabilityId } : {}),
            intlClaimId: this.detail.intlClaimId
          }
        );
        this.liabilityOpen = false;
        await this.refreshAfterChild();
      } catch (error) {
        this.notify(error);
      } finally {
        this.saving = false;
      }
    },
    deleteLiability(liability) {
      this.confirmDelete(async () => {
        try {
          await this.request(APIDELETE, 'deleteIntlLiability', {
            intlClaimId: this.detail.intlClaimId,
            liabilityId: liability.liabilityId
          });
          await this.refreshAfterChild();
        } catch (error) {
          this.notify(error);
        }
      });
    },
    async openRates() {
      this.ratesOpen = true;
      await this.loadRates();
    },
    async loadRates() {
      try {
        this.rates = await this.request(APIGET, 'getIntlExchangeRates', null);
      } catch (error) {
        this.notify(error);
      }
    },
    async saveRate() {
      if (this.saving || !this.$refs.rateForm.validate()) return;
      this.saving = true;
      try {
        await this.request(APIPOSTJSON, 'saveIntlExchangeRate', {
          rateDate: this.rateForm.rateDate,
          eurHuf: this.rateForm.eurHuf
        });
        this.rateForm.eurHuf = '';
        this.$refs.rateForm.resetValidation();
        await this.loadRates();
      } catch (error) {
        this.notify(error);
      } finally {
        this.saving = false;
      }
    }
  }
};
</script>
