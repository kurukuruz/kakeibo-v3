<script setup lang="ts">
import { computed, ref } from 'vue';
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import FileUpload, { type FileUploadSelectEvent } from 'primevue/fileupload';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import parseEntryCsv, { type ICsvEntryRow } from '../../commons/entry-csv-parser';
import TheCategorySelector from '../form/TheCategorySelector.vue';

interface IProps {
  display: boolean;
}

interface IEmits {
  (e: 'update:display', value: boolean): void;
}

const props = defineProps<IProps>();
const emit = defineEmits<IEmits>();

const innerDisplay = computed({
  get: () => props.display,
  set: (newVal) => {
    emit('update:display', newVal);
  },
});

const rows = ref<ICsvEntryRow[]>([]);
const errorMessage = ref('');
const handleFileSelect = async (event: FileUploadSelectEvent) => {
  rows.value = [];
  errorMessage.value = '';
  const file = event.files?.[0];
  if (!file) return;

  try {
    rows.value = parseEntryCsv(await file.text());
    if (rows.value.length === 0) errorMessage.value = 'CSVにデータ行がありません。';
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'CSVを読み込めませんでした。';
  }
};
</script>

<template>
  <Dialog
    v-model:visible="innerDisplay"
    header="CSVから追加"
    :modal="true"
    class="sm:-dialog-maximized"
  >
    <div class="flex flex-col gap-2">
      <p>追加するCSVファイルを選択してください。</p>
      <FileUpload
        mode="basic"
        accept=".csv,text/csv"
        choose-label="ファイルを選択"
        choose-icon="pi pi-file-import"
        :show-upload-button="false"
        :show-cancel-button="false"
        @select="handleFileSelect"
      />
      <p
        v-if="errorMessage"
        class="text-red-500"
        role="alert"
      >
        {{ errorMessage }}
      </p>
      <DataTable
        v-if="rows.length > 0"
        :value="rows"
        size="small"
        striped-rows
      >
        <Column
          field="date"
          header="日付"
        />
        <Column
          field="categoryId"
          header="費目"
          class="w-48 min-w-48"
        >
          <template #body="{ data }">
            <TheCategorySelector
              v-model="data.categoryId"
              division="payout"
              class="w-full"
            />
          </template>
        </Column>
        <Column
          field="detail"
          header="詳細"
        />
        <Column
          field="amount"
          header="金額"
        />
      </DataTable>
    </div>
    <template #footer>
      <Button
        label="閉じる"
        severity="secondary"
        @click="innerDisplay = false"
      />
    </template>
  </Dialog>
</template>
