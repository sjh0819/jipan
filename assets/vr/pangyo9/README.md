# 판교원마을9단지 VR Prototype 자산

이 폴더의 이미지는 기술 검증을 위해 생성한 범용 인테리어 샘플입니다. 판교원마을9단지 특정 세대의 실제 평면, 치수, 구조, 자재 또는 디지털 트윈이 아닙니다.

- `livingroom.png`, `kitchen.png`, `bedroom.png`, `bathroom.png`: 교체 가능한 2:1 equirectangular 원본
- 각 이름의 하위 폴더: Pannellum이 로컬 `file://`에서도 읽을 수 있도록 변환한 6면 cubemap
- cubemap 순서: `front`, `right`, `back`, `left`, `up`, `down`

실제 평면 기반 360 렌더를 확보하면 동일한 2:1 이미지로 원본 파일을 교체한 뒤 다음 변환기를 실행합니다.

```powershell
python tools/equirect_to_cubemap.py assets/vr/pangyo9/livingroom.png assets/vr/pangyo9/livingroom --size 1024
```

실제 적용 전에는 도면 사용권, 세대 타입, 카메라 위치와 높이, 구조·창호·설비 위치, 마감 사양을 함께 검증해야 합니다.
