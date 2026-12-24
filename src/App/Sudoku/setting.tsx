import { Button, Divider, Form, Segmented, Switch, message } from 'antd';
import { useState } from 'react';
import { DIFFICULTIES, DIFFICULTY_LABEL, GRID_SIZES, SIZE_LABEL } from './data';
import {
  clearBestTimes, getDefaultOptions, patchDefaultOptions, type SudokuOptions,
} from './lib';
import { u } from './lang';
import { useLocale } from '../../hook/locale-context';
import { row as _r } from '../Setting/rows-lang';

/** 数独默认设置 (挂载到 设置 → 游戏) */
export const SudokuSetting: React.FC = () => {
  const { locale } = useLocale();
  const st = (zh: string) => _r(locale, zh);
  const t = (zh: string) => u(locale, zh);
  const [ opts, setOpts ] = useState<SudokuOptions>(() => getDefaultOptions());

  const patch = (p: Partial<SudokuOptions>) => setOpts(patchDefaultOptions(p));

  return (
    <>
      <Divider orientation="left" plain>{ st('数独') }</Divider>
      <Form.Item label={ st('默认棋盘规格') } extra={ st('打开「数独」时使用的棋盘规格, 默认 ${d}') }>
        <Segmented
          value={ opts.size }
          onChange={ (v) => patch({ size: v as SudokuOptions['size'] }) }
          options={ GRID_SIZES.map((s) => ({ value: s, label: SIZE_LABEL[s] })) }
        />
      </Form.Item>
      <Form.Item label={ st('默认难度') } extra={ st('打开「数独」时使用的难度, 页面里随时可切换') }>
        <Segmented
          value={ opts.difficulty }
          onChange={ (v) => patch({ difficulty: v as SudokuOptions['difficulty'] }) }
          options={ DIFFICULTIES.map((d) => ({ value: d, label: st(DIFFICULTY_LABEL[d]) })) }
        />
      </Form.Item>
      <Form.Item label={ st('高亮相同数字') } extra={ st('选中格子后, 棋盘上相同数字的格子一起高亮') }>
        <Switch checked={ opts.highlightSame } onChange={ (v) => patch({ highlightSame: v }) } />
      </Form.Item>
      <Form.Item label={ st('高亮关联格') } extra={ st('选中格子后, 高亮同行 / 同列 / 同宫的关联格') }>
        <Switch checked={ opts.highlightPeers } onChange={ (v) => patch({ highlightPeers: v }) } />
      </Form.Item>
      <Form.Item label={ t('清空最佳纪录') } extra={ t('最佳用时按棋盘规格与难度分别记录, 清空后无法恢复') }>
        <Button size="small" danger onClick={ () => { clearBestTimes(); message.success(t('已清空最佳纪录')); } }>
          { t('清空最佳纪录') }
        </Button>
      </Form.Item>
    </>
  );
};

export default SudokuSetting;
