<template>
  <div class="mt-10">
    <h1 class="text-h5 mb-4">{{ $t('nav.routers.qualityCases') }}</h1>
    <v-alert v-if="!hasAccess" type="error">{{
      $t('quality.noAccess')
    }}</v-alert>
    <template v-else>
      <v-tabs v-model="tab">
        <v-tab>{{ $t('quality.claims') }}</v-tab>
        <v-tab>{{ $t('quality.complaints') }}</v-tab>
        <v-tab>{{ $t('intl.title') }}</v-tab>
        <v-tab>{{ $t('quality.report') }}</v-tab>
      </v-tabs>
      <v-tabs-items v-model="tab">
        <v-tab-item eager><CaseList type="claim" /></v-tab-item>
        <v-tab-item eager><CaseList type="complaint" /></v-tab-item>
        <v-tab-item eager><IntlClaimList /></v-tab-item>
        <v-tab-item>
          <v-row class="mt-2" align="center">
            <v-col cols="12" sm="4"
              ><v-text-field
                v-model="from"
                type="date"
                :label="$t('quality.from')"
            /></v-col>
            <v-col cols="12" sm="4"
              ><v-text-field v-model="to" type="date" :label="$t('quality.to')"
            /></v-col>
            <v-col cols="12" sm="4"
              ><v-btn color="primary" :loading="loading" @click="loadReport">{{
                $t('quality.search')
              }}</v-btn></v-col
            >
          </v-row>
          <v-alert
            v-if="report && report.items.some((item) => !Number(item.isMapped))"
            type="warning"
            dense
          >
            {{ $t('quality.unmappedWarning') }}
          </v-alert>
          <v-data-table
            :headers="reportHeaders"
            :items="report ? report.items : []"
            :loading="loading"
            :no-data-text="$t('quality.noData')"
          >
            <template #[`item.partnerName`]="{ item }">{{
              item.partnerName || '—'
            }}</template>
            <template #[`item.copqAmountHuf`]="{ item }">{{
              formatAmount(item.copqAmountHuf)
            }}</template>
            <template #[`item.claimAmountHuf`]="{ item }">{{
              formatAmount(item.claimAmountHuf)
            }}</template>
            <template #[`item.recoveryAmountHuf`]="{ item }">{{
              formatAmount(item.recoveryAmountHuf)
            }}</template>
            <template #[`item.complaintAmountHuf`]="{ item }">{{
              formatAmount(item.complaintAmountHuf)
            }}</template>
            <template #[`item.secondaryCostAmountHuf`]="{ item }">{{
              formatAmount(item.secondaryCostAmountHuf)
            }}</template>
          </v-data-table>
        </v-tab-item>
      </v-tabs-items>
    </template>
  </div>
</template>

<script>
import CaseList from '@/components/pages/quality/CaseList.vue';
import IntlClaimList from '@/components/pages/quality/IntlClaimList.vue';
import { APIGET } from '@/api/apiHelper';

export default {
  components: { CaseList, IntlClaimList },
  data() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const lastDay = new Date(year, now.getMonth() + 1, 0).getDate();
    return {
      tab: 0,
      from: `${year}-${month}-01`,
      to: `${year}-${month}-${lastDay}`,
      report: null,
      loading: false
    };
  },
  computed: {
    hasAccess() {
      return this.$store.state.permissions.some(
        (permission) => Number(permission) === 17
      );
    },
    reportHeaders() {
      return [
        { text: this.$t('quality.month'), value: 'reportMonth' },
        { text: this.$t('quality.category'), value: 'categoryName' },
        { text: this.$t('quality.partner'), value: 'partnerName' },
        { text: this.$t('quality.claims'), value: 'claimAmountHuf' },
        { text: this.$t('quality.recoveries'), value: 'recoveryAmountHuf' },
        { text: this.$t('quality.complaints'), value: 'complaintAmountHuf' },
        {
          text: this.$t('quality.secondaryCost'),
          value: 'secondaryCostAmountHuf'
        },
        { text: this.$t('quality.totalHuf'), value: 'copqAmountHuf' }
      ];
    }
  },
  methods: {
    formatAmount(amount) {
      return new Intl.NumberFormat(this.$i18n.locale, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(Number(amount));
    },
    async loadReport() {
      if (!this.from || !this.to || this.from > this.to) {
        this.$store.dispatch('notification/addNotification', {
          type: 'error',
          message: this.$t('quality.invalidPeriod')
        });
        return;
      }
      this.loading = true;
      this.report = null;
      try {
        const response = await APIGET(
          'getCopqReport',
          { from: this.from, to: this.to },
          this.$store.state.token
        );
        if (response.data.status !== 200)
          throw new Error(response.data.message);
        this.report = response.data.payload;
      } catch (error) {
        this.$store.dispatch('notification/addNotification', {
          type: 'error',
          message:
            error.response?.data?.message ||
            error.message ||
            this.$t('common.genericError')
        });
      } finally {
        this.loading = false;
      }
    }
  }
};
</script>
