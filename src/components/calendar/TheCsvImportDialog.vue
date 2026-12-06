<script setup lang="ts">
import { computed } from 'vue';
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import FileUpload from 'primevue/fileupload';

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
      />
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
