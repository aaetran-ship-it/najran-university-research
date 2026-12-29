"""Look of each college: colour, dark shade, motif (drawn in site/app.js) and its departments' colours."""
GROUPS = [('health', 'الكليات الصحية', 'Health colleges', ['nurs', 'med', 'pharm', 'ams', 'dent']),
          ('science', 'الكليات العلمية', 'Science colleges', ['eng', 'cs', 'sci']),
          ('human', 'الكليات الإنسانية', 'Humanities colleges', ['app', 'adm', 'edu', 'sha', 'lang']),
          ('other', 'فرع شرورة والمراكز البحثية', 'Sharurah branch and research centres', ['shr', 'res'])]
_t = lambda color, deep, motif: dict(color=color, deep=deep, motif=motif)
THEME = {
 'nurs': _t('#C2447A', '#5E1B3A', 'heart'), 'med': _t('#B3262E', '#570F16', 'pulse'), 'pharm': _t('#0F8A5F', '#07432F', 'hex'),
 'ams': _t('#0E7F93', '#073F4A', 'wave'), 'dent': _t('#2A78AB', '#173F5C', 'arc'), 'eng': _t('#B45512', '#5A2A0A', 'grid'),
 'cs': _t('#4B4FC9', '#20225F', 'node'), 'sci': _t('#1C5D99', '#0C2C4B', 'orbit'), 'app': _t('#876507', '#4A3808', 'steps'),
 'adm': _t('#2F6F6B', '#143634', 'bars'), 'edu': _t('#7A3E9D', '#391C4B', 'book'), 'sha': _t('#3F7D3A', '#1C3B1A', 'star'),
 'lang': _t('#A4482F', '#4C2014', 'quote'), 'shr': _t('#7D5F42', '#3E2F20', 'dune'), 'res': _t('#4A5B70', '#212B37', 'dots'),
}
_wheel = ['#1C5D99', '#B45512', '#0F8A5F', '#7A3E9D', '#B3262E', '#0E7F93', '#876507', '#C2447A', '#4B4FC9']
def _from(c):
    i = _wheel.index(c) if c in _wheel else 0
    return _wheel[i:] + _wheel[:i]
DEPT_COLORS = {k: _from(v['color']) for k, v in THEME.items()}
