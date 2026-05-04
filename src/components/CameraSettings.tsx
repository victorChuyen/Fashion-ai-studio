// @ts-nocheck
import React from 'react';
import { Camera } from 'lucide-react';
import { Select, Label } from './ui';
import { LENSES, APERTURES, CAMERAS, ISOS } from '../lib/constants';

export const CameraSettings = ({ settings, onChange }) => {
    return (
        <div className="space-y-3 border-t border-slate-800/50 pt-3">
            <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-slate-400" />
                <Label>Thông số Máy ảnh</Label>
            </div>
            <div className="grid grid-cols-2 gap-3">
                <div>
                    <Label>Ống kính</Label>
                    <Select className="mt-1" value={settings.lens} onChange={(e) => onChange('lens', e.target.value)}>
                        {LENSES.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                    </Select>
                </div>
                <div>
                    <Label>Khẩu độ</Label>
                    <Select className="mt-1" value={settings.aperture} onChange={(e) => onChange('aperture', e.target.value)}>
                        {APERTURES.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                    </Select>
                </div>
                <div>
                    <Label>Máy ảnh sử dụng</Label>
                    <Select className="mt-1" value={settings.camera} onChange={(e) => onChange('camera', e.target.value)}>
                        {CAMERAS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                    </Select>
                </div>
                <div>
                    <Label>ISO</Label>
                    <Select className="mt-1" value={settings.iso} onChange={(e) => onChange('iso', e.target.value)}>
                        {ISOS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                    </Select>
                </div>
            </div>
        </div>
    );
};