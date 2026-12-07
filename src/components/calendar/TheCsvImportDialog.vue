<script setup lang="ts">
import { computed, ref } from 'vue';
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import FileUpload, { type FileUploadSelectEvent } from 'primevue/fileupload';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import Checkbox from 'primevue/checkbox';
import InputText from 'primevue/inputtext';
import parseEntryCsv, { type ICsvEntryRow } from '../../commons/entry-csv-parser';
import { registerEntry } from '../../dba/entries';
import { useBookListStore } from '../../stores/book-list';
import { storeToRefs } from 'pinia';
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
const successMessage = ref('');
const isSaving = ref(false);

const bookListStore = useBookListStore();
const { activeBookId } = storeToRefs(bookListStore);

const handleFileSelect = async (event: FileUploadSelectEvent) => {
  rows.value = [];
  errorMessage.value = '';
  successMessage.value = '';
  const file = event.files?.[0];
  if (!file) return;

  try {
    rows.value = parseEntryCsv(await file.text());
    if (rows.value.length === 0) errorMessage.value = 'CSVにデータ行がありません。';
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'CSVを読み込めませんでした。';
  }
};

const saveEntries = async () => {
  const bookId = activeBookId.value;
  if (!bookId) {
    errorMessage.value = '家計簿が選択されていません。';
    return;
  }

  const selectedRows = rows.value.filter((row) => row.selected);
  if (selectedRows.length === 0) {
    errorMessage.value = '登録する行を選択してください。';
    return;
  }

  if (selectedRows.some((row) => !row.categoryId)) {
    errorMessage.value = '登録するすべての行で費目を選択してください。';
    return;
  }

  const entries = selectedRows.map((row) => ({ ...row }));
  const registeredRows = new Set<ICsvEntryRow>();
  let registeredCount = 0;
  isSaving.value = true;
  errorMessage.value = '';
  successMessage.value = '';

  try {
    for (const entry of entries) {
      await registerEntry(bookId, {
        date: entry.date,
        categoryId: entry.categoryId,
        memo: entry.detail,
        amount: entry.amount,
        division: 'payout',
      });
      registeredRows.add(selectedRows[registeredCount]);
      registeredCount += 1;
    }

    rows.value = rows.value.filter((row) => !registeredRows.has(row));
    successMessage.value = `${registeredCount}件登録しました。`;
  } catch (error) {
    rows.value = rows.value.filter((row) => !registeredRows.has(row));
    errorMessage.value = error instanceof Error
      ? `${registeredCount}件登録後にエラーが発生しました。残りの行を確認して再度登録してください。(${error.message})`
      : `${registeredCount}件登録後にエラーが発生しました。残りの行を確認して再度登録してください。`;
  } finally {
    isSaving.value = false;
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
      <FileUpload
        mode="basic"
        accept=".csv,text/csv"
        choose-label="ファイルを選択"
        choose-icon="pi pi-file-import"
        :show-upload-button="false"
        :show-cancel-button="false"
        :disabled="isSaving"
        @select="handleFileSelect"
      />
      <p
        v-if="errorMessage"
        class="text-red-500"
        role="alert"
      >
        {{ errorMessage }}
      </p>
      <p
        v-if="successMessage"
        class="text-green-600"
        role="status"
      >
        {{ successMessage }}
      </p>
      <DataTable
        v-if="rows.length > 0"
        :value="rows"
        size="small"
        striped-rows
      >
        <Column
          field="selected"
          header="登録"
        >
          <template #body="{ data }">
            <Checkbox
              v-model="data.selected"
              binary
              :disabled="isSaving"
            />
          </template>
        </Column>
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
        >
          <template #body="{ data }">
            <InputText
              v-model="data.detail"
              class="w-full"
            />
          </template>
        </Column>
        <Column
          field="amount"
          header="金額"
        />
      </DataTable>
    </div>
    <template #footer>
      <Button
        label="登録"
        icon="pi pi-cloud-upload"
        :loading="isSaving"
        :disabled="rows.length === 0 || isSaving"
        @click="saveEntries"
      />
    </template>
  </Dialog>
</template>
