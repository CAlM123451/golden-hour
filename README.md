# 黄金一小时 · 急诊可达性地图

2026 高德空间智能开发者大赛 · 探图者计划 · **V2 作品（形式 B）**

输入一个地址 → 调高德找周边有急诊的医院 → 用高德路径规划算到达时间 → 地图打点 + 可达性评分 + 可执行建议。

- **在线体验**：https://calm123451.github.io/golden-hour/
- **源码**：https://github.com/CAlM123451/golden-hour

## 用到了哪些高德能力（能力清单）

| 类别 | 接口 | 用途 |
|---|---|---|
| Web 服务 API | `v3/geocode/geo` 地理编码 | 把输入的地址转成经纬度（起点定位） |
| Web 服务 API | `v3/place/around` 周边搜索（types=090100\|090200） | 找 8 km 内医院 POI（名称/地址/电话/等级/坐标） |
| Web 服务 API | `v3/direction/driving` 驾车路径规划 | 算驾车的到达时间与距离、路线折线 |
| Web 服务 API | `v3/direction/walking` 步行路径规划 | 算步行的到达时间与距离 |
| Web 服务 API | `v4/direction/bicycling` 骑行路径规划 | 算骑行的到达时间与距离 |
| Web 服务 API | `v3/staticmap` 静态地图 | JS API 不可用时的降级底图 |
| Web 服务 API | `v3/geocode/regeo` 逆地理编码 | （预留）反查起点所属行政区 |
| JS API 2.0 | `AMap.Map / CircleMarker / Polyline / InfoWindow / Scale` | 交互地图：可拖拽缩放、点击查看医院详情、画真实路线 |

## 本地运行

单文件，直接双击 `index.html` 即可（或任意静态服务器）。

## 数据与边界

- 医院来源：高德 POI，types `090100|090200`（综合医院 / 专科医院）；已过滤药店、科普馆等非急诊资源。
- POI 不含「是否设急诊科」的官方标注；结果仅作可达性示意，**非医疗建议**，实际急救请拨打 120。
- 所有调用在前端完成，不保存任何用户数据。
